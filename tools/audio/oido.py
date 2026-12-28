"""Escucha los sonidos con modelos de IA (el agente no oye). Se instala fuera del repo, ver LEEME.md.
  F:/sfx-biblioteca/oido/venv/Scripts/python tools/audio/oido.py audio/sfx salida.json [solo-estos,ids]
Por sonido: z = cuánto se parece a lo que debe ser (3 claro, 2 dudoso, menos no lo parece), real = 0-1 grabado o artificial,
gusto y calidad = notas 1-10 del modelo de Meta (solo valen para comparar entre sonidos de largo parecido), y a qué suena."""
import glob, json, os, re, sys
os.environ.setdefault('EARSHOT_HOME', 'F:/sfx-biblioteca/oido/modelos')
os.environ.setdefault('HF_HOME', 'F:/sfx-biblioteca/oido/modelos/meta')
import numpy as np

# qué debe parecer cada sonido (en inglés, que es lo que entienden los modelos)
QUE = {
    'zombi_ve': 'a zombie groaning', 'zombi_at': 'a zombie growling and attacking', 'zombi_mu': 'a zombie dying groan',
    'arana_at': 'a giant spider hissing and clicking', 'arana_mu': 'a bug being squashed',
    'oni_ve': 'a big monster growling', 'oni_at': 'a big monster roaring', 'oni_mu': 'a big monster dying groan',
    'jefe_ve': 'a huge monster roaring', 'jefe_at': 'a huge monster roaring', 'jefe_mu': 'a huge monster dying roar',
    'shuten_ve': 'a deep evil laugh', 'kappa_ve': 'a frog croaking', 'kappa_at': 'a frog croaking', 'kappa_mu': 'a frog croaking and splashing',
    'kasa_ve': 'a creaky wooden goblin', 'kasa_at': 'an umbrella snapping open', 'kasa_mu': 'wood breaking',
    'rokuro_ve': 'a ghostly woman moaning', 'rokuro_at': 'a woman screaming', 'rokuro_mu': 'a woman wailing',
    'cuervo_ve': 'a crow cawing', 'cuervo_at': 'a crow cawing', 'cuervo_mu': 'a bird squawking',
    'karura_ve': 'a giant eagle screeching', 'karura_at': 'a giant eagle screeching', 'karura_mu': 'a giant bird dying screech',
    'tela_ve': 'cloth flapping in the wind', 'tela_at': 'cloth whipping', 'tela_mu': 'fabric tearing',
    'sierpe_ve': 'a snake hissing', 'sierpe_at': 'a snake hissing and striking', 'sierpe_mu': 'a snake hissing',
    'medusa_ve': 'a slimy creature bubbling', 'medusa_at': 'a wet squelch', 'medusa_mu': 'a wet splat',
    'duende_ve': 'a goblin laughing', 'duende_at': 'a goblin shouting', 'duende_mu': 'a goblin yelping in pain',
    'lobo_ve': 'a wolf howling', 'lobo_at': 'a wolf snarling and biting', 'lobo_mu': 'a dog whimpering',
    'cangrejo_ve': 'crab claws clicking', 'cangrejo_at': 'crab claws snapping', 'cangrejo_mu': 'a shell cracking',
    'ciempies_ve': 'a giant insect screeching', 'ciempies_at': 'a giant insect screeching', 'ciempies_mu': 'a giant insect dying',
    'marino_ve': 'a deep sea monster roaring', 'marino_at': 'a deep sea monster roaring', 'marino_mu': 'a deep sea monster roaring',
    'hidra_ve': 'a dragon roaring', 'hidra_at': 'a dragon roaring', 'hidra_mu': 'a dragon roaring',
    'paso_piedra': 'a footstep on stone', 'paso_madera': 'a footstep on a wooden floor', 'paso_crujido': 'a wooden floorboard creaking',
    'paso_tierra': 'a footstep on dirt', 'paso_agua': 'a footstep in water', 'paso_arroyo': 'a footstep in shallow water', 'paso_pesado': 'a heavy giant footstep',
    'blunt': 'a heavy blunt weapon hitting a body', 'kick': 'a punch hitting a body', 'splat': 'a bloody flesh squelch', 'boom': 'an explosion',
    'parry': 'swords clashing', 'block': 'a weapon hitting a wooden shield', 'hurt': 'a man grunting in pain',
    'whoosh': 'a whoosh', 'dash': 'a fast whoosh', 'jump': 'a person jumping, cloth movement', 'land': 'a person landing on the ground', 'skid': 'feet sliding on gravel',
    'hook': 'a grappling hook being thrown', 'zip': 'a rope sliding fast', 'morph': 'a magical transformation', 'peril': 'a warning alarm', 'omen': 'a deep gong',
    'prize': 'a game reward chime', 'tap': 'a wooden click', 'ally': 'a friendly notification', 'spell': 'a magic spell being cast', 'ready': 'a bell chime', 'charge': 'energy charging up',
    'slice': 'a sword slicing', 'swish': 'a sword swing', 'spin': 'a sword swing', 'iai': 'a sword slicing', 'unsheathe': 'a sword being drawn', 'sheath': 'a sword being sheathed',
}
base = lambda f: re.sub(r'(_\d+)?(__\w+)?\.\w+$', '', os.path.basename(f))


class Oido:
    def __init__(self, meta=True):
        from earshot import vocab, realness, audio
        from earshot.models import clap
        self.v, self.r, self.audio, self.clap = vocab.get(), realness, audio, clap.get()
        self.vocab, self.aes = vocab, None
        if meta:
            import torch
            from audiobox_aesthetics.infer import AesPredictor
            import audiobox_aesthetics.infer as inf  # ventanas de 4 s en vez de 10: casi todo dura menos y va el doble de rápido
            f = inf.make_inference_batch; inf.make_inference_batch = lambda w, *_, **k: f(w, 4, 4, **k)
            self.aes = AesPredictor(checkpoint_pth=None)
            self.torch = torch

    def notas(self, clips):
        out = []
        for i in range(0, len(clips), 6):
            out += self.aes.forward([{'path': self.torch.from_numpy(np.ascontiguousarray(c)).float()[None], 'sample_rate': 48000} for c in clips[i:i + 6]])
        return out

    def escucha(self, clips, ques):
        """clips = lista de audios mono a 48 kHz, ques = qué debe parecer cada uno"""
        from earshot.match import score_queries
        E = self.clap.embed_audio(clips); R = self.r.score_clips(clips); N = self.notas(clips) if self.aes else [None] * len(clips); out = []
        for x, q, e, r, n in zip(clips, ques, E, R, N):
            z = score_queries(e, [q], None, self.v)[0]['z']
            o = {'z': round(float(z), 2), 'real': round(float(r['p_real']), 2) if r else 0, 'dur': round(len(x) / 48000, 2),
                 'suena': [f'{t} {zz:.1f}' for t, _, zz, _ in self.v.top_terms(e, k=3, exclude=('quality', 'production'))]}
            if n: o.update(gusto=round(float(n['CE']), 2), calidad=round(float(n['PQ']), 2))
            out.append(o)
        return out


if __name__ == '__main__':
    ids = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
    F = [f for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.mp3')) + glob.glob(os.path.join(sys.argv[1], '*.wav'))) if base(f) in QUE and (not ids or base(f) in ids)]
    O = Oido(); C = [np.asarray(O.audio.load(f, mono=True), np.float32) for f in F]
    R = {os.path.splitext(os.path.basename(f))[0]: r for f, r in zip(F, O.escucha(C, [QUE[base(f)] for f in F]))}
    json.dump(R, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    for k, r in sorted(R.items(), key=lambda t: t[1]['z']):
        print(f"{k:15} z{r['z']:5.1f} real{r['real']:5.2f} gusto{r.get('gusto', 0):5.1f} cal{r.get('calidad', 0):5.1f} {r['dur']:4.1f}s  {' | '.join(r['suena'])}")
