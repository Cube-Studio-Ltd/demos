// The same two-player channel carries room and manual WebRTC connections.
export class Pair {
  constructor(onOpen, onData, onClose, note, namespace = "sf-coast-v2-") {
    Object.assign(this, { onOpen, onData, onClose, note, namespace });
    this.epoch = 0;
  }
  close() {
    this.epoch++;
    this.send = null;
    this.conn?.close();
    this.peer?.destroy();
    this.pc?.close();
    clearTimeout(this.deadline);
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
    const prefix = this.namespace;
    let started = false;
    const fail = (msg) => {
      if (token !== this.epoch) return;
      this.close();
      if (started) this.onClose();
      else this.note(msg, null, "failed");
    };
    const timeout = (ms, msg) => {
      clearTimeout(this.deadline);
      this.deadline = setTimeout(() => fail(msg), ms);
    };
    this.note("Connecting to the room service…", null, "busy");
    timeout(
      12000,
      "Room service did not respond. Check your connection and retry.",
    );
    let peer;
    try {
      peer = new Peer(this.host ? prefix + id : undefined, { debug: 0 });
    } catch {
      fail(
        "WebRTC could not start in this browser. Try a current Chrome or Edge.",
      );
      return;
    }
    this.peer = peer;
    const attach = (conn) => {
      if (this.conn) {
        conn.close();
        return;
      }
      this.conn = conn;
      let replied = false;
      const progress = () => {
        if (
          replied ||
          started ||
          token !== this.epoch ||
          !conn.peerConnection?.remoteDescription
        )
          return;
        replied = true;
        this.note(
          "Partner found. Opening the WebRTC connection…",
          null,
          "busy",
        );
      };
      conn.peerConnection?.addEventListener("signalingstatechange", progress);
      progress();
      timeout(
        20000,
        "The peer connection did not open within 20 seconds. Keep both tabs open and retry. If it repeats, try another network.",
      );
      conn.on("open", () => {
        if (token !== this.epoch) return;
        clearTimeout(this.deadline);
        started = true;
        this.send = (data) => conn.send(data);
        this.onOpen(this.host);
      });
      conn.on("data", (data) => {
        if (token === this.epoch) this.onData(data);
      });
      conn.on("close", () => {
        fail(
          "The room closed or is already in use. Ask your friend for a fresh code.",
        );
      });
      conn.on("error", () => {
        fail(
          "The peer connection failed. Keep the host tab open and retry, or try another network.",
        );
      });
    };
    peer.on("open", () => {
      if (token !== this.epoch) return;
      clearTimeout(this.deadline);
      if (this.host)
        this.note(
          "Room " + id + " is open. Send the invite to your friend.",
          id,
        );
      else {
        this.note(
          "Room service connected. Contacting room " + id + "…",
          null,
          "busy",
        );
        attach(
          peer.connect(prefix + id, { reliable: true, serialization: "json" }),
        );
      }
    });
    peer.on("connection", (conn) => {
      if (this.host && token === this.epoch) attach(conn);
      else conn.close();
    });
    peer.on("error", (err) => {
      if (
        started &&
        ["network", "server-error", "socket-error", "socket-closed"].includes(
          err.type,
        )
      )
        return;
      fail(
        err.type === "peer-unavailable"
          ? "Room " +
              id +
              " was not found. Check the code and ask the host to keep their room open."
          : err.type === "unavailable-id"
            ? "That room code is taken. Create another room."
            : "Room service error (" +
              err.type +
              "). Try again or use Direct connection.",
      );
    });
    peer.on("disconnected", () => {
      if (!started)
        fail(
          "Lost the room service connection. Create or join the room again.",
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
