import { CarCard } from "@/components/cars/CarCard";
import { listApprovedCars } from "@/lib/repositories/cars";

export const dynamic = "force-dynamic";

interface CarsPageProps {
  searchParams?: Promise<{
    q?: string;
  }>;
}

export default async function CarsPage({ searchParams }: CarsPageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const query = typeof resolvedSearchParams.q === "string" ? resolvedSearchParams.q : "";
  const cars = await listApprovedCars(query);

  return (
    <section className="section">
      <div className="hero-copy">
        <span className="kicker">Garagem</span>
        <h1 className="page-title">Cartas de carros aprovadas</h1>
        <p className="subtitle">
          Aqui ficam os carros prontos para jogo. Use a busca para filtrar por marca, modelo, versao ou nome
          da fonte.
        </p>

        <form className="hero-actions" method="get">
          <input className="input" name="q" defaultValue={query} placeholder="Buscar carro..." />
          <button className="button" type="submit">
            Buscar
          </button>
          <a href="/cars" className="button-ghost">
            Limpar
          </a>
        </form>
      </div>

      {cars.length ? (
        <div className="card-grid">
          {cars.map((car) => (
            <CarCard key={car.id} car={car} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          Nenhum carro aprovado ainda. Use a pagina de importacao e depois aprove os registros na revisao.
        </div>
      )}
    </section>
  );
}
