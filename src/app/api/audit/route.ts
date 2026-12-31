import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    const url = new URL(request.url);
    const entity = url.searchParams.get("entity")?.trim() || undefined;

    const logs = await prisma.auditLog.findMany({
      where: entity ? { entity } : undefined,
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return ok({ logs });
  } catch (error) {
    return handleApiError(error);
  }
}
