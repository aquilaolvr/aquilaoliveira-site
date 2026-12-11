export type ProjectStatus = "processando" | "rascunho" | "publicado" | "falhou";
export type Category = "tv" | "eventos" | "publicidade" | "politica";

export type Results = Partial<Record<
  "views" | "alcance" | "impressoes" | "publico" | "curtidas" | "comentarios" | "compartilhamentos" | "salvamentos",
  number
>> & { fonte?: string };

export interface Project {
  id?: string;
  slug: string;
  number: string | null;
  title: string | null;
  client: string | null;
  category: Category | null;
  subgroup: string | null;
  /** Categorias marcadas à mão (slugs da tabela categorias); vazio = automático. */
  categorias?: string[] | null;
  role: string | null;
  role_en?: string | null;
  year: string | null;
  description?: string | null;
  cover_url: string | null;
  clip_mp4_url: string | null;
  clip_webm_url: string | null;
  /** Prévia vertical (720×1280), só de material gravado/editado em pé: toca no celular e no carrossel. */
  clip_v_mp4_url?: string | null;
  clip_v_webm_url?: string | null;
  /** "v" = o trabalho é vertical de origem: no computador só aparece no carrossel (sem cortar a imagem).
   *  Detectada pelo worker no vídeo de origem (migration 0028) ou escolhida no painel. */
  orientation?: "h" | "v" | null;
  /** true = orientação escolhida à mão no painel; o worker não sobrescreve. */
  orientation_manual?: boolean | null;
  /** Tamanho de exibição do vídeo de origem (já com a rotação), lido pelo worker. */
  video_width?: number | null;
  video_height?: number | null;
  stills: string[];
  /** Fotos e vídeos de bastidor, na ordem da galeria interna (lib/midias.ts). */
  midias?: unknown;
  video_url: string | null;
  results: Results;
  featured: boolean;
  sort_order: number | null;
  status: ProjectStatus;
  error?: string | null;
  source?: string;
  suggested_title?: string | null;
  suggested_description?: string | null;
  thumb_source_url?: string | null;
  dados_base?: Record<string, unknown>;
  ficha_tecnica?: string | null;
  marca_id?: string | null;
  agencia_id?: string | null;
  produtora_id?: string | null;
  link_info?: Record<string, string | number>;
  frameio_file_id?: string | null;
  frameio_file_name?: string | null;
  frameio_folder_name?: string | null;
  duration_seconds?: number | null;
  created_at?: string;
  updated_at?: string;
  published_at?: string | null;
}

export interface JobLog {
  id: number;
  project_id: string | null;
  job_id: number | null;
  level: "info" | "warn" | "error";
  step: string;
  message: string;
  created_at: string;
}
