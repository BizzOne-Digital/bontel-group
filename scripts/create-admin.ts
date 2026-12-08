/**
 * Create or promote an admin account. No credentials are hardcoded.
 *   npm run create-admin -- --email you@example.com --name "Your Name"
 * The password is read from the ADMIN_PASSWORD env var or prompted (hidden) in the terminal.
 */
import bcrypt from "bcryptjs";
import readline from "node:readline";
import { connect } from "./_db";
import { User } from "../src/models/User";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function promptHidden(q: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    let muted = false;
    out._writeToOutput = (s: string) => (muted ? out.output.write("*") : out.output.write(s));
    rl.question(q, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

async function main() {
  const email = (arg("email") ?? "").trim().toLowerCase();
  const name = arg("name") ?? "Administrator";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Provide a valid --email");
  const password = process.env.ADMIN_PASSWORD || (await promptHidden("Admin password (min 12 chars): "));
  if (password.length < 12 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error("Password must be at least 12 characters and include letters and numbers.");
  }
  const mongoose = await connect();
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { name, role: "admin", active: true, passwordHash }, $setOnInsert: { email } },
    { upsert: true, returnDocument: "after" }
  );
  console.log(`Admin ready: ${user.email}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
