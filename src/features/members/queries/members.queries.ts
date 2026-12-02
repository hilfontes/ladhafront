import "server-only";

import { z } from "zod";

import { apiGet } from "@/lib/api/client";
import { MEMBERS_PAGE_SIZE } from "../constants";
import { type MemberFilters, toApiQuery } from "../schemas/member-filters.schema";
import {
  memberDetailSchema,
  paginatedAuditEntriesSchema,
  paginatedMembersSchema,
  provinceSchema,
  type MemberDetail,
  type PaginatedAuditEntries,
  type PaginatedMembers,
  type Province,
} from "../schemas/member.schema";

export function getMembers(filters: MemberFilters): Promise<PaginatedMembers> {
  return apiGet("/members", paginatedMembersSchema, {
    ...toApiQuery(filters),
    page: filters.page ?? 1,
    limit: MEMBERS_PAGE_SIZE,
  });
}

/** Lança ApiError (status 404) se não existir — a página chama notFound(). */
export function getMember(id: string): Promise<MemberDetail> {
  return apiGet(`/members/${encodeURIComponent(id)}`, memberDetailSchema);
}

export function getMemberHistory(id: string, page = 1): Promise<PaginatedAuditEntries> {
  return apiGet(`/members/${encodeURIComponent(id)}/history`, paginatedAuditEntriesSchema, {
    page,
    limit: 20,
  });
}

export function getProvinces(): Promise<Province[]> {
  return apiGet("/locations/provinces", z.array(provinceSchema));
}
