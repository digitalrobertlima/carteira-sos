"""Confere os endereços da Carteira SOS contra a biblioteca bip_utils (implementação independente, em Python).
Uso: node tests/gerar-cruzado.mjs > /tmp/cruzado.json && python3 tests/conferir_cruzado.py /tmp/cruzado.json
"""
import json, sys
from bip_utils import (Bip39SeedGenerator, Bip39Languages, Bip44, Bip49, Bip84, Bip86, Bip44Coins, Bip49Coins,
                       Bip84Coins, Bip86Coins, Bip44Changes, Bip32Slip10Secp256k1, EthAddrEncoder)

casos = json.load(open(sys.argv[1]))
LING = {"pt": Bip39Languages.PORTUGUESE, "en": Bip39Languages.ENGLISH}
total = 0
for caso in casos:
    seed = Bip39SeedGenerator(caso["frase"], LING[caso["idioma"]]).Generate(caso["senhaExtra"])
    teste = caso["rede"] == "teste"
    classes = {
        "legado": (Bip44, Bip44Coins.BITCOIN_TESTNET if teste else Bip44Coins.BITCOIN),
        "segwit-compat": (Bip49, Bip49Coins.BITCOIN_TESTNET if teste else Bip49Coins.BITCOIN),
        "segwit": (Bip84, Bip84Coins.BITCOIN_TESTNET if teste else Bip84Coins.BITCOIN),
        "taproot": (Bip86, Bip86Coins.BITCOIN_TESTNET if teste else Bip86Coins.BITCOIN),
    }
    for tipo in caso["carteira"]["bitcoin"]:
        cls, moeda = classes[tipo["id"]]
        conta = cls.FromSeed(seed, moeda).Purpose().Coin().Account(0)
        assert conta.PublicKey().ToExtended() == tipo["chaveConta"], (tipo["id"], "chave da conta")
        for i, e in enumerate(tipo["enderecos"]):
            esperado = conta.Change(Bip44Changes.CHAIN_EXT).AddressIndex(i).PublicKey().ToAddress()
            assert esperado == e["endereco"], (caso["idioma"], tipo["id"], i, esperado, e["endereco"])
            total += 1
    raiz = Bip32Slip10Secp256k1.FromSeed(seed)
    assert format(int.from_bytes(raiz.FingerPrint().ToBytes(), "big"), "08x") == caso["carteira"]["impressaoDigital"]
    for padrao in caso["carteira"]["evm"]:
        for e in padrao["enderecos"]:
            pub = raiz.DerivePath(e["caminho"]).PublicKey().KeyObject()
            esperado = EthAddrEncoder.EncodeKey(pub)
            assert esperado == e["endereco"], (padrao["id"], e["caminho"], esperado, e["endereco"])
            total += 1
print(f"OK: {len(casos)} frases, {total} endereços conferidos, impressões digitais e chaves de conta iguais.")
