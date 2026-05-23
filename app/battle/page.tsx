import { BattleBoard } from "@/components/battle/BattleBoard";
import { buildRandomBattle, saveBattle } from "@/lib/repositories/battles";

export const dynamic = "force-dynamic";

export default async function BattlePage() {
  const battle = await buildRandomBattle();

  if (!battle) {
    return (
      <section className="hero-copy">
        <span className="kicker">Batalha</span>
        <h1 className="page-title">Nenhuma batalha disponivel ainda</h1>
        <p className="subtitle">
          Para jogar, primeiro seed as pistas e aprove pelo menos dois carros. Se o banco estiver vazio, use
          a importacao ou rode o seed local.
        </p>
        <div className="hero-actions">
          <a href="/admin/import" className="button">
            Importar carros
          </a>
          <a href="/admin/review" className="button-secondary">
            Revisar carros
          </a>
        </div>
      </section>
    );
  }

  await saveBattle(battle);

  return <BattleBoard outcome={battle} />;
}
