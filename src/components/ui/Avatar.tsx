/** Foto da pessoa ou a inicial do nome num círculo. */
export function Avatar({ nome, foto, tamanho = 40 }: { nome: string; foto?: string; tamanho?: number }) {
  const inicial = nome.trim().charAt(0).toUpperCase() || '?';
  return foto ? (
    <img className="avatar" src={foto} alt="" width={tamanho} height={tamanho} />
  ) : (
    <span className="avatar" aria-hidden="true" style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.42 }}>
      {inicial}
    </span>
  );
}
