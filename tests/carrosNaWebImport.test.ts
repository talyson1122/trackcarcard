import { describe, expect, it } from "vitest";
import { parseCarrosNaWebHtml } from "../lib/importers/carrosNaWebParser";
import { extractCatalogDetailUrls, looksLikePlaceholderDetailPage } from "../lib/importers/carrosNaWebSource";

describe("carros na web source helpers", () => {
  it("extracts unique ficha links from catalog pages", () => {
    const html = `
      <html>
        <body>
          <a href="fichadetalhe.asp?codigo=123">A</a>
          <a href="/fichadetalhe.asp?codigo=456">B</a>
          <a href="https://www.carrosnaweb.com.br/fichadetalhe.asp?codigo=123">dup</a>
          <a href="https://example.com/ignore">ignore</a>
        </body>
      </html>
    `;

    expect(extractCatalogDetailUrls(html, "https://www.carrosnaweb.com.br/catalogo.asp?varnome=911")).toEqual([
      "https://www.carrosnaweb.com.br/fichadetalhe.asp?codigo=123",
      "https://www.carrosnaweb.com.br/fichadetalhe.asp?codigo=456",
    ]);
  });

  it("flags placeholder detail pages", () => {
    expect(
      looksLikePlaceholderDetailPage(`
        <html><head><title>Carros na Web - O Maior Banco de Dados de Carros da Internet</title></head>
        <body><p>Ocorreu um erro.</p></body></html>
      `),
    ).toBe(true);

    expect(
      looksLikePlaceholderDetailPage(`
        <html>
          <body>
            MOTOR
            TRANSMISSÃO
            SUSPENSÃO
            FREIOS
            DESEMPENHO
            CONSUMO
          </body>
        </html>
      `),
    ).toBe(false);
  });
});

describe("carros na web parser", () => {
  it("parses technical sections and paired columns", () => {
    const html = `
      <html>
        <head>
          <title>Carros na Web | Porsche 911 Carrera 3.0 2026 | Ficha Técnica</title>
        </head>
        <body>
          <table>
            <tr><td colspan="4">MOTOR</td></tr>
            <tr>
              <td>Potência máxima</td><td>450 cv</td>
              <td>Torque máximo</td><td>55 kgfm</td>
            </tr>
            <tr><td colspan="4">TRANSMISSÃO</td></tr>
            <tr>
              <td>Tração</td><td>Traseira</td>
              <td>Câmbio</td><td>Automatizado de 8 marchas</td>
            </tr>
            <tr><td colspan="4">SUSPENSÃO</td></tr>
            <tr>
              <td>Dianteira</td><td>Independente, multibraço</td>
              <td>Elemento elástico</td><td>Mola helicoidal</td>
            </tr>
            <tr>
              <td>Traseira</td><td>Independente, multibraço</td>
              <td>Elemento elástico</td><td>Mola helicoidal</td>
            </tr>
            <tr><td colspan="4">FREIOS</td></tr>
            <tr>
              <td>Dianteiros</td><td>Disco ventilado</td>
              <td>Traseiros</td><td>Disco ventilado</td>
            </tr>
            <tr><td colspan="4">DESEMPENHO</td></tr>
            <tr>
              <td>Velocidade máxima</td><td>294 km/h</td>
              <td>Aceleração 0-100 km/h</td><td>3,9 s</td>
            </tr>
            <tr><td colspan="4">CONSUMO</td></tr>
            <tr>
              <td>Urbano</td><td>7 km/l</td>
              <td>Rodoviário</td><td>9,6 km/l</td>
            </tr>
            <tr><td colspan="4">DIMENSÕES</td></tr>
            <tr>
              <td>Comprimento</td><td>4500 mm</td>
              <td>Largura</td><td>1852 mm</td>
            </tr>
            <tr>
              <td>Distância entre-eixos</td><td>2450 mm</td>
              <td>Altura</td><td>1302 mm</td>
            </tr>
          </table>
        </body>
      </html>
    `;

    const parsed = parseCarrosNaWebHtml(html, "https://www.carrosnaweb.com.br/fichadetalhe.asp?codigo=41245");

    expect(parsed.brand).toBe("Porsche");
    expect(parsed.model).toBe("911");
    expect(parsed.version).toContain("Carrera 3.0");
    expect(parsed.year).toBe(2026);
    expect(parsed.power).toBe("450 cv");
    expect(parsed.torque).toBe("55 kgfm");
    expect(parsed.traction).toBe("Traseira");
    expect(parsed.gearbox).toBe("Automatizado de 8 marchas");
    expect(parsed.frontSuspension).toBe("Independente, multibraço");
    expect(parsed.rearSuspension).toBe("Independente, multibraço");
    expect(parsed.frontBrake).toBe("Disco ventilado");
    expect(parsed.rearBrake).toBe("Disco ventilado");
    expect(parsed.zeroToHundred).toBe("3,9 s");
    expect(parsed.topSpeed).toBe("294 km/h");
    expect(parsed.cityConsumption).toBe("7 km/l");
    expect(parsed.roadConsumption).toBe("9,6 km/l");
    expect(parsed.length).toBe("4500 mm");
    expect(parsed.width).toBe("1852 mm");
    expect(parsed.wheelbase).toBe("2450 mm");
    expect(parsed.height).toBe("1302 mm");
  });
});
