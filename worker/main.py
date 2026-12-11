"""Linha de comando do worker.

  python -m worker run            # loop: processa a fila (e, se FRAMEIO_POLL=true, procura arquivos novos)
  python -m worker once           # processa o que estiver na fila e sai (usado no GitHub Actions)
  python -m worker poll-frameio   # plano B sem webhook: enfileira arquivos novos da pasta
  python -m worker instagram      # importa posts novos do Instagram como rascunhos de projeto
  python -m worker metricas       # atualiza views/curtidas (YouTube, Vimeo, Instagram) para o dashboard
  python -m worker thumb-test VIDEO [SAIDA]   # testa só a thumb, sem banco nem Frame.io
"""
import sys
import time
from pathlib import Path

from . import config
from .log import console


def cli():
    args = sys.argv[1:]
    cmd = args[0] if args else "run"
    if cmd == "thumb-test":
        if len(args) < 2:
            sys.exit("uso: python -m worker thumb-test VIDEO [SAIDA]")
        from .thumbs import build
        out = Path(args[2] if len(args) > 2 else "worker/.tmp/thumb-test")
        r = build(Path(args[1]), out)
        console("thumb", f"duração {r.duration:.1f}s · trechos em {r.points}")
        console("thumb", f"origem {r.width}×{r.height} ({'vertical' if r.orientation == 'v' else 'horizontal'}) → saída {r.out_width}×{r.out_height}")
        for f in (r.mp4, r.webm, r.poster):
            console("thumb", f"{f}  ({f.stat().st_size / 1024:.0f} KB)")
        return

    from .db import Supabase
    from .instagram import poll_instagram
    from .pipeline import poll_frameio, process_queue
    db = Supabase()
    if cmd == "once":
        if config.FRAMEIO_POLL:
            poll_frameio(db)
        if config.INSTAGRAM_POLL:
            try:
                poll_instagram(db)
            except Exception as e:  # Instagram fora do ar não pode travar a fila
                console("instagram", f"erro: {e}", "error")
        process_queue(db)
    elif cmd == "instagram":
        poll_instagram(db)
    elif cmd == "metricas":
        from .metricas import atualizar_metricas
        atualizar_metricas(db)
    elif cmd == "poll-frameio":
        poll_frameio(db)
    elif cmd == "run":
        console("worker", f"rodando — verificando a fila a cada {config.POLL_SECONDS}s")
        while True:
            try:
                if config.FRAMEIO_POLL:
                    poll_frameio(db)
                process_queue(db)
            except Exception as e:  # o loop nunca morre
                console("worker", f"erro no ciclo: {e}", "error")
            time.sleep(config.POLL_SECONDS)
    else:
        sys.exit(__doc__)
