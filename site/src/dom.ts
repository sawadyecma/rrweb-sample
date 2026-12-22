/** id で要素を取得する。見つからなければ例外を投げる。 */
export function getById<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`#${id} が見つかりません`);
  return element as T;
}
