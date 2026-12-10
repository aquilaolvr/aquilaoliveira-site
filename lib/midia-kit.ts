/** Mídia kit (/midia-kit, link fechado: fora do menu, do sitemap e do Google).
 *  Conteúdo vindo do portfólio do Instagram (@aquilaolvr). Para atualizar: troque as fotos em
 *  public/media/midia-kit/ e os números aqui. */
export type PortItem = { img: string; likes: string; video?: boolean };
export type PortSection = { title: string; text?: string; items: PortItem[] };

import { HIGHLIGHTS } from "@/lib/v2";
import { mediaSrc } from "@/lib/media";

const img = (n: string) => mediaSrc(`/media/midia-kit/${n}.webp`);

export const MIDIA_KIT = {
  name: "ÁQUILA",
  emoji: "👾",
  handle: "aquilaolvr",
  instagram: "https://www.instagram.com/aquilaolvr/",
  cover: img("trajetoria-1"), // a capa do Instagram é um vídeo; aqui vai a foto da mesma gravação
  bio: "Áquila Oliveira é Diretor Criativo com mais de 10 anos de carreira no mercado audiovisual, especializado em desenvolver soluções criativas e estratégicas para campanhas políticas, publicitárias, institucionais e videoclipes. Além da liderança criativa e operacional, possui expertise técnica como Editor de vídeos, Motion Designer e especialista em direção de fotografia e gestão de projetos e equipes.",
  sections: [
    { title: "Trajetória", items: [
      { img: img("trajetoria-1"), likes: "10 mil", video: true },
      { img: img("trajetoria-2"), likes: "753", video: true },
      { img: img("trajetoria-3"), likes: "304" },
      { img: img("trajetoria-4"), likes: "270" },
      { img: img("trajetoria-5"), likes: "122" },
    ] },
    { title: "Trabalhos anteriores",
      text: "Reconhecido por transformar ideias em produções impactantes e experiências visuais memoráveis, Áquila já colaborou com grandes marcas como TV Globo, Devassa, Gotemburgo Volvo, UniFTC e AFROPUNK BA, bem como em projetos musicais para Xandy Harmonia, Parangolé e Olodum. Ao lado de sua equipe especializada, atua conectando marcas e públicos de forma autêntica e inovadora, garantindo qualidade e eficiência em cada entrega.",
      items: [
        { img: img("trabalhos-1"), likes: "388" },
        { img: img("trabalhos-2"), likes: "220", video: true },
        { img: img("trabalhos-3"), likes: "100" },
        { img: img("trabalhos-4"), likes: "87" },
        { img: img("trabalhos-5"), likes: "237" },
      ] },
    { title: "Viagens", items: [
      { img: img("viagens-1"), likes: "210" },
      { img: img("viagens-2"), likes: "122" },
      { img: img("viagens-3"), likes: "138" },
      { img: img("viagens-4"), likes: "116" },
      { img: img("viagens-5"), likes: "191" },
    ] },
    { title: "Bastidores", items: [
      { img: img("bastidores-1"), likes: "388" },
      { img: img("bastidores-2"), likes: "279" },
      { img: img("bastidores-3"), likes: "249", video: true },
      { img: img("bastidores-4"), likes: "160" },
      { img: img("bastidores-5"), likes: "168", video: true },
    ] },
  ] as PortSection[],
  insights: [
    { value: "3,3 mil", label: "Total de seguidores" },
    { value: "44", label: "Posts publicados" },
    { value: "Dez 2015", label: "Data de entrada" },
  ],
  contact: { email: "contato@aquilaoliveira.com", site: "aquilaoliveira.com", whatsapp: "+55 71 98674-4015", whatsappUrl: "https://wa.me/5571986744015" },
  /** Marcas e artistas (portfólio 2026: "Com quem crio"). */
  brands: ["Governo Federal", "Sony Music", "ChatGPT", "AFROPUNK", "TV Globo", "Rede Bahia", "Bayer", "Leroy Merlin", "Seda", "Petrobahia", "IDW", "Devassa", "Gotemburgo Volvo", "UniFTC", "Afrolatin Travels", "Confederação Baiana de Triathlon"],
  artists: ["Xanddy Harmonia", "Tony Salles", "Parangolé", "Olodum", "Filhos de Jorge", "Delacruz", "Ítalo Melo", "Igor Kannário", "Anitta", "Ludmilla", "Xande de Pilares", "Leo Santana", "É o Tchan"],
};

const likes = (s: string) => parseFloat(s.replace(",", ".")) * (/mil/.test(s) ? 1000 : 1);

/** Os posts com mais curtidas (sem repetir a mesma foto de seções diferentes). */
export function topPosts(n = 6): PortItem[] {
  const all = MIDIA_KIT.sections.flatMap(s => s.items);
  return [...all].sort((a, b) => likes(b.likes) - likes(a.likes))
    .filter((x, i, arr) => arr.findIndex(y => y.likes === x.likes) === i)
    .slice(0, n);
}

/** Números do mídia kit: Instagram + os destaques já confirmados do site. */
export function kitNumbers(): { v: string; l: string }[] {
  return [
    { v: MIDIA_KIT.insights[0].value, l: "seguidores no Instagram" },
    { v: topPosts(1)[0].likes, l: "curtidas no post mais visto" },
    ...HIGHLIGHTS.filter(h => h.validado).slice(0, 2).map(h => ({ v: h.valor, l: h.rotulo })),
  ];
}
