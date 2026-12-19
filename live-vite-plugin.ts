import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import type { Plugin } from "vite";

import { WebSocket, WebSocketServer } from "ws";

import type { LiveSocket } from "./src/lib/live-relay.server";

function liveSocket(socket: WebSocket): LiveSocket {
  return {
    get readyState() {
      return socket.readyState;
    },
    send(data) {
      if (socket.bufferedAmount > 256 * 1024) throw new Error("Voice connection is too slow");
      socket.send(data);
    },
    close(code = 1000, reason) {
      if (socket.readyState !== WebSocket.OPEN) return socket.terminate();
      socket.close(code, reason);
      const timer = setTimeout(() => socket.terminate(), 1000);
      timer.unref();
      socket.once("close", () => clearTimeout(timer));
    },
    onMessage(handler) {
      socket.on("message", (data, binary) => {
        if (binary) return handler(data);
        let bytes: Buffer;
        if (Array.isArray(data)) bytes = Buffer.concat(data);
        else if (Buffer.isBuffer(data)) bytes = data;
        else bytes = Buffer.from(new Uint8Array(data));
        handler(bytes.toString("utf8"));
      });
    },
    onClose(handler) {
      socket.on("close", handler);
    },
    onError(handler) {
      socket.on("error", handler);
    },
  };
}

function upgradeRequest(request: IncomingMessage): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) {
      headers.append(name, item);
    }
  }
  const host = request.headers.host;
  if (!host) throw new Error("Missing voice request host");
  const protocol =
    "encrypted" in request.socket && request.socket.encrypted === true ? "https:" : "http:";
  const origin = new URL(`${protocol}//${host}`).origin;
  const url = new URL(request.url ?? "/", origin);
  if (url.origin !== origin) throw new Error("Invalid voice request URL");
  return new Request(url, { method: request.method ?? "GET", headers });
}

function rejectUpgrade(socket: Duplex, status: number) {
  if (!socket.destroyed) {
    socket.end(
      `HTTP/1.1 ${status} Voice connection rejected\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`,
    );
  }
}

type Relay = typeof import("./src/lib/live-relay.server");

function isRelay(module: unknown): module is Relay {
  return (
    typeof module === "object" &&
    module !== null &&
    "getLiveConfig" in module &&
    typeof module.getLiveConfig === "function" &&
    "validateLiveUpgrade" in module &&
    typeof module.validateLiveUpgrade === "function" &&
    "bindLiveConnection" in module &&
    typeof module.bindLiveConnection === "function"
  );
}

export function liveVoiceDev(): Plugin {
  let dispose: (() => void) | undefined;
  return {
    name: "live-voice-dev",
    apply: "serve",
    configureServer(server) {
      const httpServer = server.httpServer;
      if (!httpServer) throw new Error("Live voice preview requires Vite's HTTP server");
      const sockets = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024 });
      let disposed = false;
      const upgrade = (request: IncomingMessage, socket: Duplex, head: Buffer) => {
        if (request.url?.split("?", 1)[0] !== "/api/live") return;
        socket.on("error", () => {});
        const timer = setTimeout(() => socket.destroy(), 10_000);
        timer.unref();
        void (async () => {
          try {
            const relay: unknown = await server.ssrLoadModule("/src/lib/live-relay.server.ts");
            if (!isRelay(relay)) return rejectUpgrade(socket, 503);
            const config = relay.getLiveConfig();
            const rejection = relay.validateLiveUpgrade(upgradeRequest(request), {
              allowMissingOrigin: true,
            });
            if (rejection) return rejectUpgrade(socket, rejection.status);
            if (socket.destroyed) return;
            sockets.handleUpgrade(request, socket, head, (connection) => {
              const browser = liveSocket(connection);
              relay.bindLiveConnection(browser, config, {
                waitUntil(task) {
                  void task.catch(() => browser.close(1011, "Voice processing failed"));
                },
              });
            });
          } catch {
            rejectUpgrade(socket, 503);
          } finally {
            clearTimeout(timer);
          }
        })();
      };
      httpServer.on("upgrade", upgrade);
      dispose = () => {
        if (disposed) return;
        disposed = true;
        httpServer.off("upgrade", upgrade);
        if (dispose) httpServer.off("close", dispose);
        for (const socket of sockets.clients) socket.terminate();
        sockets.close();
      };
      httpServer.once("close", dispose);
    },
    closeBundle() {
      dispose?.();
    },
  };
}
