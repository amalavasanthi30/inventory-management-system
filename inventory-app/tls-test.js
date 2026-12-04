
import tls from "node:tls";

const hosts = [
    "ac-68uojoq-shard-00-00.pvmocy4.mongodb.net",
    "ac-68uojoq-shard-00-01.pvmocy4.mongodb.net",
    "ac-68uojoq-shard-00-02.pvmocy4.mongodb.net"
];

for (const host of hosts) {
    await new Promise((resolve) => {
        const socket = tls.connect({
            host,
            port: 27017,
            servername: host
        });

        socket.on("secureConnect", () => {
            console.log(host, "TLS SUCCESS");
            socket.end();
            resolve();
        });

        socket.on("error", (error) => {
            console.log(host, "TLS FAILED:", error.message);
            resolve();
        });
    });
}
