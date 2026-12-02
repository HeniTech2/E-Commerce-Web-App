-- User: saved delivery addresses (array of { id, name, phone, street, city, isDefault })
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "addresses" JSONB NOT NULL DEFAULT '[]';