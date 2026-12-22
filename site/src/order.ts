import { getById } from './dom';

/** 注文フォーム。クーポンを使うと合計が NaN になる不具合を、わざと入れてある。 */
export function setupOrder(onBug: () => void) {
  const form = getById<HTMLFormElement>('order');
  const count = getById<HTMLOutputElement>('count');
  const countDown = getById<HTMLButtonElement>('count-down');
  const coupon = getById<HTMLInputElement>('coupon');
  const total = getById<HTMLOutputElement>('total');
  const result = getById('order-result');
  let quantity = 1;

  const calculate = () => {
    const price = Number(new FormData(form).get('bento'));
    // わざと入れた不具合：「100円引き」は数値に直せないので NaN になる
    const discount = coupon.checked ? Number('100円引き') : 0;
    return price * quantity - discount;
  };

  const update = () => {
    count.value = String(quantity);
    countDown.disabled = quantity <= 1;
    const wasBroken = total.value.startsWith('NaN');
    const amount = calculate();
    total.value = `${Number.isNaN(amount) ? 'NaN' : amount.toLocaleString('ja-JP')}円`;
    result.textContent = '';
    if (Number.isNaN(amount) && !wasBroken) onBug();
  };

  const changeQuantity = (diff: number) => {
    quantity = Math.max(1, quantity + diff);
    update();
  };

  countDown.addEventListener('click', () => changeQuantity(-1));
  getById('count-up').addEventListener('click', () => changeQuantity(1));
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    result.textContent = Number.isNaN(calculate())
      ? '注文できませんでした。時間をおいてお試しください。'
      : '注文しました。（デモなので、どこにも送っていません）';
  });
  update();
}
