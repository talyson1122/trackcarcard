import { ReviewWorkspace } from "@/components/admin/ReviewWorkspace";
import { listPendingCars } from "@/lib/repositories/cars";

export const dynamic = "force-dynamic";

export default async function AdminReviewPage() {
  const cars = await listPendingCars();

  return (
    <section className="section">
      <div className="hero-copy">
        <span className="kicker">Admin</span>
        <h1 className="page-title">Revisar carros importados</h1>
        <p className="subtitle">
          Corrija os dados extraidos, salve a revisao e aprove apenas o que estiver pronto para entrar no
          jogo.
        </p>
      </div>

      <ReviewWorkspace initialCars={cars} />
    </section>
  );
}
