import { loadConfig } from "./config.js";
import { connectDatabase } from "./db.js";
import { hashPassword } from "./security.js";
import { email, password } from "./validation.js";

let client;
try {
  const config = loadConfig();
  const targetEmail = email.parse(process.env.ADMIN_EMAIL);
  const nextPassword = password.parse(process.env.ADMIN_PASSWORD);
  const connection = await connectDatabase(config);
  client = connection.client;
  const user = await connection.db
    .collection("users")
    .findOne({ email: targetEmail });
  if (!user) throw new Error("Aucun compte ne correspond à ADMIN_EMAIL.");
  await connection.db
    .collection("users")
    .updateOne(
      { id: user.id },
      {
        $set: {
          passwordHash: await hashPassword(nextPassword),
          updatedAt: new Date().toISOString(),
        },
      },
    );
  await connection.db.collection("sessions").deleteMany({ userId: user.id });
  console.log(
    "Mot de passe remplacé. Toutes les sessions de ce compte ont été révoquées.",
  );
} catch (error) {
  console.error(
    error.name === "ZodError"
      ? "Renseignez ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères minimum)."
      : "Réinitialisation impossible : vérifiez le compte et la connexion privée à MongoDB.",
  );
  process.exitCode = 1;
} finally {
  await client?.close();
}
