import { db } from "@/lib/db";
import { getMediaRoot } from "@/lib/env";
import { auditMediaStorage } from "@/features/media/service";

// Audit en lecture seule du stockage des médias : rien n'est supprimé ni modifié.
// Les médias non utilisés se gèrent depuis l'administration (Médias → Non utilisés).

function formatPath(value: string): string {
  // Les noms de fichiers orphelins peuvent contenir des caractères de contrôle.
  return JSON.stringify(value).replace(
    /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,
    (character) => `\\u{${character.codePointAt(0)!.toString(16)}}`,
  );
}

async function main(): Promise<void> {
  const details = process.argv.includes("--details");
  if (details && !process.stdout.isTTY) {
    console.error("L'option --details exige une sortie vers un terminal.");
    process.exitCode = 1;
    return;
  }

  const { missingFiles, orphanFiles } = await auditMediaStorage();

  if (details) console.log(`Racine des médias : ${formatPath(getMediaRoot())}`);
  console.log(
    `\nFichiers manquants (référencés en base) : ${missingFiles.length}`,
  );
  if (details) {
    for (const key of missingFiles) console.log(`  - ${formatPath(key)}`);
  }

  console.log(
    `\nFichiers orphelins (absents de la base) : ${orphanFiles.length}`,
  );
  if (details) {
    for (const key of orphanFiles) console.log(`  - ${formatPath(key)}`);
  }

  if (missingFiles.length > 0) process.exitCode = 1;
}

main()
  .finally(() => db.$disconnect())
  .catch(() => {
    console.error(
      "L'audit des médias a échoué. Vérifiez la connexion à la base et l'accès au stockage.",
    );
    process.exitCode = 1;
  });
