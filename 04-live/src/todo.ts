import { getById } from './dom.ts';

/** 記録対象にするための、小さな TODO リスト。rrweb には依存しない。 */
export function setupTodo() {
  const form = getById<HTMLFormElement>('todo-form');
  const input = getById<HTMLInputElement>('todo-input');
  const list = getById<HTMLUListElement>('todo-list');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';

    const label = document.createElement('label');
    label.append(checkbox, input.value);

    const item = document.createElement('li');
    item.append(label);
    list.append(item);

    input.value = '';
  });
}
