import "server-only";

import { MAX_PROOF_BYTES } from "../constants";

/** Comprovativo de um FormData: null se não veio; "invalid" se excede 5 MB. */
export function readProof(formData: FormData): File | null | "invalid" {
  const proof = formData.get("proof");
  if (!(proof instanceof File) || proof.size === 0) return null;
  if (proof.size > MAX_PROOF_BYTES) return "invalid";
  return proof;
}
