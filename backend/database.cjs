'use strict';
const admin = require('../admin.cjs');
const schema = [
  'CREATE TABLE IF NOT EXISTS members(id uuid PRIMARY KEY,email text UNIQUE NOT NULL,label text NOT NULL,role text NOT NULL,salt text NOT NULL,hash text NOT NULL, diary jsonb NOT NULL DEFAULT \'{"version":1,"records":[],"plans":[]}\',rev int DEFAULT 0, invite text UNIQUE,until_at timestamptz)',
  'ALTER TABLE members ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS verify_key text, ADD COLUMN IF NOT EXISTS verify_until timestamptz, ADD COLUMN IF NOT EXISTS reset_key text, ADD COLUMN IF NOT EXISTS reset_until timestamptz, ADD COLUMN IF NOT EXISTS trial_until timestamptz',
  'CREATE TABLE IF NOT EXISTS sessions(id text PRIMARY KEY,member uuid REFERENCES members ON DELETE CASCADE,expires timestamptz NOT NULL)',
  'CREATE TABLE IF NOT EXISTS links(id uuid PRIMARY KEY,patient uuid UNIQUE REFERENCES members, specialist uuid REFERENCES members, pain boolean NOT NULL, notes boolean NOT NULL)',
  'ALTER TABLE links ADD COLUMN IF NOT EXISTS span boolean NOT NULL DEFAULT false',
  'ALTER TABLE links ADD COLUMN IF NOT EXISTS program jsonb',
  'ALTER TABLE links ADD COLUMN IF NOT EXISTS program_rev integer NOT NULL DEFAULT 0',
  'CREATE TABLE IF NOT EXISTS replies(id uuid PRIMARY KEY,link uuid REFERENCES links ON DELETE CASCADE,body text NOT NULL,sent timestamptz DEFAULT now())',
];
module.exports = async function database(db) {
  const query = async (sql, ...args) => (await db.query(sql, args)).rows;
  for (const s of [...schema, ...admin.schema]) await query(s);
  return query;
};
