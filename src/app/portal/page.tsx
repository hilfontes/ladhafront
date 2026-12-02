import { redirect } from "next/navigation";

import { ROUTES } from "@/constants/routes";

export default function PortalHome() {
  redirect(ROUTES.portal.payments);
}
