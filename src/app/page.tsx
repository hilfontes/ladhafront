import { redirect } from "next/navigation";

import { ROUTES } from "@/constants/routes";

// TODO(UC-A01): encaminhar para /login quando não houver sessão.
export default function HomePage() {
  redirect(ROUTES.dashboard);
}
