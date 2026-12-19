"""Teste no navegador real (Chrome via Playwright) do arquivo dist/carteira-sos.html.
Confere: bloqueio de internet, leitura da frase, endereços, senha extra, procura de endereço, criar frase e limpar.
Uso: python3 tests/navegador.py [caminho/do/chrome] [pasta-para-capturas]
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ARQUIVO = (RAIZ / "dist" / "carteira-sos.html").as_uri()
CHROME = sys.argv[1] if len(sys.argv) > 1 else None
CAPTURAS = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
ABANDON = "abandon " * 11 + "about"

def checar(cond, msg):
    if not cond:
        raise AssertionError(msg)
    print("  ✓", msg)

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
    ctx = nav.new_context(viewport={"width": 1100, "height": 900})
    pagina = ctx.new_page()
    pedidos, erros = [], []
    pagina.on("request", lambda r: pedidos.append(r.url))
    pagina.on("pageerror", lambda e: erros.append(str(e)))
    pagina.on("console", lambda m: erros.append(m.text) if m.type == "error" and "Content Security Policy" not in m.text else None)
    pagina.goto(ARQUIVO)
    pagina.wait_for_selector("html[data-pronto='1']")

    print("Internet bloqueada:")
    resultado = pagina.evaluate("""async () => {
        try { await fetch('https://example.com/'); return 'conseguiu'; } catch (e) { return 'bloqueado'; } }""")
    checar(resultado == "bloqueado", "fetch para a internet é bloqueado pela própria página")
    externos = [u for u in pedidos if not u.startswith("file:") and not u.startswith("data:")]
    checar(not externos, f"nenhum pedido de rede saiu da página ({externos})")
    ctx.set_offline(True); pagina.evaluate("dispatchEvent(new Event('offline'))")
    checar(pagina.is_hidden("#aviso-rede"), "sem internet: aviso de conexão some")
    ctx.set_offline(False); pagina.evaluate("dispatchEvent(new Event('online'))")
    checar(pagina.is_visible("#aviso-rede"), "com internet: aviso de conexão aparece")

    print("Abrir palavras:")
    pagina.fill("#frase", "1. abandon 2. abandon 3 abandon 4 abandon 5 abandon 6 abandon 7 abandon 8 abandon 9 abandon 10 abandon 11 abandon 12 abuot")
    checar("Palavra 12" in pagina.inner_text("#retorno-frase") and "about" in pagina.inner_text("#retorno-frase"),
           "palavra errada é apontada com sugestão")
    checar(pagina.is_disabled("#abrir"), "botão fica desligado com frase inválida")
    pagina.fill("#frase", ABANDON)
    checar("Frase válida" in pagina.inner_text("#retorno-frase"), "frase válida reconhecida (inglês)")
    pagina.click("#abrir")
    pagina.wait_for_selector(".digital")
    texto = pagina.inner_text("#resultado")
    checar("73c5da0a" in texto, "impressão digital correta")
    for end in ["bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr", "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu",
                "37VucYSaXLCAsxYyAPfbSi9eh4iEcbShgf", "1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA", "0x9858EfFD232B4033E47d90003D41EC34EcaEda94"]:
        checar(end in texto, f"endereço {end[:14]}… aparece")
    if CAPTURAS:
        pagina.screenshot(path=str(CAPTURAS / "1-abrir.png"), full_page=True)

    print("Senha extra:")
    pagina.check("#tem-senha"); pagina.fill("#senha", " TREZOR")
    checar("espaço" in pagina.inner_text("#avisos-senha"), "aviso de espaço no começo da senha extra")
    pagina.fill("#senha", "TREZOR"); pagina.click("#abrir"); pagina.wait_for_selector(".digital")
    checar("73c5da0a" not in pagina.inner_text("#resultado"), "com senha extra, a impressão digital muda")

    print("Conferir endereço:")
    pagina.click("[data-aba=aba-conferir]")
    pagina.fill("#alvo", "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu"); pagina.click("#procurar")
    pagina.wait_for_selector("#resultado-procura .retorno")
    checar("Não encontrado" in pagina.inner_text("#resultado-procura"), "com a senha extra errada, o endereço NÃO é achado")
    pagina.click("[data-aba=aba-abrir]"); pagina.uncheck("#tem-senha")
    pagina.click("[data-aba=aba-conferir]"); pagina.click("#procurar")
    for _ in range(50):  # a página proíbe eval (CSP), então espera aqui do lado de fora
        if "pertence" in pagina.inner_text("#resultado-procura"):
            break
        pagina.wait_for_timeout(100)
    checar("m/84'/0'/0'/0/0" in pagina.inner_text("#resultado-procura"), "sem senha extra, acha o caminho m/84'/0'/0'/0/0")
    if CAPTURAS:
        pagina.screenshot(path=str(CAPTURAS / "2-conferir.png"), full_page=True)

    print("Criar frase:")
    pagina.click("[data-aba=aba-criar]"); pagina.click("#gerar")
    palavras = pagina.locator(".grade li").all_inner_texts()
    checar(len(palavras) == 24, "24 palavras sorteadas")
    if CAPTURAS:
        pagina.screenshot(path=str(CAPTURAS / "3-criar.png"), full_page=True)
    pagina.click("[data-aba=aba-abrir]"); pagina.fill("#frase", " ".join(palavras))
    checar("24 palavras em português" in pagina.inner_text("#retorno-frase"), "frase sorteada é válida em português")

    print("Limpar:")
    pagina.click("#limpar")
    checar(pagina.input_value("#frase") == "" and pagina.inner_text("#resultado") == "", "Limpar tudo apaga palavras e resultados")
    if CAPTURAS:
        pagina.click("[data-aba=aba-ajuda]")
        pagina.screenshot(path=str(CAPTURAS / "4-ajuda.png"), full_page=True)

    checar(not erros, f"nenhum erro de JavaScript ({erros})")
    nav.close()
print("TUDO OK")
