// The same two-player channel carries room and manual WebRTC connections.
export class Pair {
  constructor(onOpen, onData, onClose, note) {
    Object.assign(this, { onOpen, onData, onClose, note });
    this.epoch = 0;
  }
  close() {
    this.epoch++;
    this.send = null;
    this.conn?.close();
    this.peer?.destroy();
    this.pc?.close();
    this.conn = this.peer = this.pc = null;
  }
  room(code) {
    this.close();
    const token = this.epoch;
    this.host = !code;
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const id =
      code ||
      Array.from(
        crypto.getRandomValues(new Uint8Array(6)),
        (n) => alphabet[n % alphabet.length],
      ).join("");
    const prefix = "sf-coast-v1-";
    const peer = new Peer(this.host ? prefix + id : undefined, { debug: 0 });
    this.peer = peer;
    const attach = (conn) => {
      if (this.conn) {
        conn.close();
        return;
      }
      this.conn = conn;
      conn.on("open", () => {
        if (token !== this.epoch) return;
        this.send = (data) => conn.send(data);
        this.onOpen(this.host);
      });
      conn.on("data", (data) => {
        if (token === this.epoch) this.onData(data);
      });
      conn.on("close", () => {
        if (token === this.epoch) this.onClose();
      });
      conn.on("error", () => {
        if (token === this.epoch)
          this.note("Connection failed. Try a new room or Direct connection.");
      });
    };
    peer.on("open", () => {
      if (token !== this.epoch) return;
      if (this.host)
        this.note(
          "Room " + id + " is open. Send the invite to your friend.",
          id,
        );
      else
        attach(
          peer.connect(prefix + id, { reliable: true, serialization: "json" }),
        );
    });
    peer.on("connection", (conn) => {
      if (this.host && token === this.epoch) attach(conn);
      else conn.close();
    });
    peer.on("error", (err) => {
      if (token === this.epoch)
        this.note(
          "Room service: " + err.type + ". Try again or use Direct connection.",
        );
    });
  }
  async direct(kind, code) {
    if (kind === "accept") {
      if (!this.pc || !this.host)
        throw Error("Create an invitation here first.");
      await this.pc.setRemoteDescription(this.decode(code, "answer"));
      return "";
    }
    const remote = kind === "answer" ? this.decode(code, "offer") : null;
    this.close();
    const token = this.epoch;
    this.host = kind === "offer";
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    this.pc = pc;
    const attach = (ch) => {
      ch.onopen = () => {
        if (token !== this.epoch) return;
        this.send = (data) => {
          if (ch.readyState === "open" && ch.bufferedAmount < 65536)
            ch.send(JSON.stringify(data));
        };
        this.onOpen(this.host);
      };
      ch.onmessage = (e) => {
        if (token === this.epoch) {
          try {
            this.onData(JSON.parse(e.data));
          } catch {}
        }
      };
      ch.onclose = () => {
        if (token === this.epoch) this.onClose();
      };
    };
    if (remote) {
      pc.ondatachannel = (e) => attach(e.channel);
      await pc.setRemoteDescription(remote);
    } else attach(pc.createDataChannel("coast", { ordered: true }));
    await pc.setLocalDescription(
      remote ? await pc.createAnswer() : await pc.createOffer(),
    );
    if (pc.iceGatheringState !== "complete")
      await new Promise((resolve) => {
        const timer = setTimeout(done, 3500);
        function done() {
          clearTimeout(timer);
          pc.removeEventListener("icegatheringstatechange", change);
          resolve();
        }
        function change() {
          if (pc.iceGatheringState === "complete") done();
        }
        pc.addEventListener("icegatheringstatechange", change);
      });
    if (token !== this.epoch) throw Error("Connection cancelled.");
    return btoa(JSON.stringify(pc.localDescription));
  }
  decode(code, type) {
    try {
      const d = JSON.parse(atob(code.trim()));
      if (d.type === type && typeof d.sdp === "string") return d;
    } catch {}
    throw Error("Paste the complete " + type + " code.");
  }
}
