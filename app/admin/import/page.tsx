import { ImportWorkspace } from "@/components/admin/ImportWorkspace";
import { listRecentImportLogs } from "@/lib/repositories/imports";

export const dynamic = "force-dynamic";

export default async function AdminImportPage() {
  const recentLogs = await listRecentImportLogs(12);

  return (
    <section className="section">
      <div className="hero-copy">
        <span className="kicker">Admin</span>
        <h1 className="page-title">Importacao controlada</h1>
        <p className="subtitle">
          Cole URLs do Carros na Web, uma por linha. O sistema baixa o HTML, expande catalogos em fichas,
          salva os dados brutos em cars_raw, normaliza os campos e deixa o carro em revisao.
        </p>
      </div>

      <ImportWorkspace recentLogs={recentLogs} />
    </section>
  );
}
