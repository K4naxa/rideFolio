import { Prisma } from "prisma/generated/client";
import { canonicalParts } from "./data/canonical-parts.data";
import { normalizePartName } from "@repo/validation";

/**
 * Must stay byte-identical to the normalizer used by the runtime part
 * resolver. If these drift, matching silently stops working while the
 * database still looks healthy.
 */

export async function seedCanonicalParts(tx: Prisma.TransactionClient): Promise<void> {
  console.log("🔩 Seeding canonical parts...");

  const seen = new Map<string, string>();
  for (const p of canonicalParts) {
    for (const raw of [p.name, ...p.aliases]) {
      const key = normalizePartName(raw);
      const owner = seen.get(key);
      if (owner && owner !== p.code) {
        throw new Error(`Alias collision: "${raw}" claimed by both ${owner} and ${p.code}`);
      }
      seen.set(key, p.code);
    }
  }

  let created = 0;
  let updated = 0;

  for (const p of canonicalParts) {
    const existing = await tx.canonicalPart.findUnique({
      where: { code: p.code },
      select: { id: true },
    });

    const part = await tx.canonicalPart.upsert({
      where: { code: p.code },
      update: {
        name: p.name,
        normalizedName: normalizePartName(p.name),
        category: p.category,
        positional: p.positional,
        sortOrder: p.sortOrder,
        isActive: true,
        vehicleTypes: { set: p.vehicleTypes.map((code) => ({ code })) },
      },
      create: {
        code: p.code,
        name: p.name,
        normalizedName: normalizePartName(p.name),
        category: p.category,
        positional: p.positional,
        sortOrder: p.sortOrder,
        vehicleTypes: { connect: p.vehicleTypes.map((code) => ({ code })) },
      },
    });

    // eslint-disable-next-line no-unused-expressions
    existing ? updated++ : created++;

    const normalized = [...new Set([p.name, ...p.aliases].map(normalizePartName))].filter(Boolean);

    // Replace rather than append, so removing an alias from the data file
    // actually removes it. Aliases owned by other parts are left untouched.
    await tx.partAlias.deleteMany({
      where: { canonicalPartId: part.id, normalized: { notIn: normalized } },
    });

    await tx.partAlias.createMany({
      data: normalized.map((n) => ({
        normalized: n,
        canonicalPartId: part.id,
      })),
      skipDuplicates: true,
    });
  }

  const retired = await tx.canonicalPart.updateMany({
    where: { code: { notIn: canonicalParts.map((p) => p.code) } },
    data: { isActive: false },
  });

  const aliasCount = await tx.partAlias.count();

  console.log(
    `✅ Canonical parts seeded — ${created} created, ${updated} updated, ` +
      `${retired.count} deactivated, ${aliasCount} aliases`,
  );
}
