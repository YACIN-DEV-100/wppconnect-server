/**
 * Vocal ou fichier audio reçu d'un joueur. Le bot ne l'écoute pas : il répond
 * seulement qu'il faut écrire ou contacter l'assistance. On lui signale donc
 * le vocal SANS son contenu (ni téléchargement, ni audio dans le webhook).
 */
export function isVoiceMessage(event: any, data: any): boolean {
  return (
    event === 'onmessage' && (data?.type === 'ptt' || data?.type === 'audio')
  );
}

/** Ce que le bot reçoit d'un vocal : qui, quand, quel type. Jamais l'audio. */
export function voiceNotice(data: any): Record<string, unknown> {
  const { id, from, type, t, timestamp, notifyName } = data;
  return { id, from, type, t, timestamp, notifyName };
}
