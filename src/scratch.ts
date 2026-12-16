import dns from "node:dns";
import { signToken, verifyToken } from "./utils/jwt";

dns.setServers(["8.8.8.8", "8.8.4.4"]);


const token = signToken("64f1a2b3c4d5e6f7a8b9c0d1");
console.log("Token:", token);
console.log("Decoded:", verifyToken(token));

// Tamper with the token by changing its last character
const tampered = token.slice(0, -1) + (token.endsWith("a") ? "b" : "a");
try {
  verifyToken(tampered);
} catch (err: any) {
  console.log("Tampered token error:", err.name);
}