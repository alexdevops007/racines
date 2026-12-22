import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../apps/api/src/config.js";

const base = {
  APP_ORIGIN: "http://localhost:3000",
  MONGODB_DB: "racines_test",
};

test("configuration refuses an unfinished Atlas password placeholder", () => {
  assert.throws(
    () =>
      loadConfig({
        ...base,
        MONGODB_URI:
          "mongodb+srv://fixture-user:<db_password>@cluster.example.test/",
      }),
    /valeur modèle/,
  );
});

test("production requires an explicit MongoDB URI and database name", () => {
  assert.throws(
    () =>
      loadConfig({
        NODE_ENV: "production",
        APP_ORIGIN: "https://preprod.example.test",
        MONGODB_DB: "racines_preprod",
      }),
    /MONGODB_URI est obligatoire/,
  );
  assert.throws(
    () =>
      loadConfig({
        NODE_ENV: "production",
        APP_ORIGIN: "https://preprod.example.test",
        MONGODB_URI: "mongodb://database.example.test:27017",
      }),
    /MONGODB_DB est obligatoire/,
  );
});

test("development still accepts an explicit local MongoDB configuration", () => {
  const config = loadConfig({
    ...base,
    MONGODB_URI: "mongodb://127.0.0.1:27017",
  });
  assert.equal(config.dbName, "racines_test");
  assert.equal(config.production, false);
});
