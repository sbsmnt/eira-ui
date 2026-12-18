/** Repeatable pseudo-random numbers, so the server and the browser draw the same page. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const DAY = 86_400_000;
/** The last day of sales. Fixed, for the same reason. */
const today = Date.UTC(2026, 11, 17);

export type Day = { date: string; revenue: number; orders: number; refunds: number };

/** 180 days: the longest period, and the one before it to compare with. */
export const days: Day[] = (() => {
  const random = seeded(11);
  return Array.from({ length: 180 }, (_, at) => {
    const time = today - (179 - at) * DAY;
    const weekend = [0, 6].includes(new Date(time).getUTCDay());
    const orders = Math.round((22 + at * 0.09 + random() * 12) * (weekend ? 1.35 : 1));
    return {
      date: new Date(time).toISOString().slice(0, 10),
      orders,
      revenue: Math.round(orders * (27 + random() * 8)),
      refunds: random() > 0.6 ? Math.round(1 + random() * 2) : 0,
    };
  });
})();

export const sum = (list: Day[], key: "revenue" | "orders" | "refunds") =>
  list.reduce((total, day) => total + day[key], 0);

export const products = [
  { name: "Morning beans", price: 11.5, share: 0.34 },
  { name: "Night shift", price: 12.5, share: 0.24 },
  { name: "Decaf, honestly", price: 12, share: 0.16 },
  { name: "Stone mug", price: 18, share: 0.14 },
  { name: "Paper filters", price: 4.5, share: 0.07 },
  { name: "Gift card", price: 25, share: 0.05 },
];

const customers = [
  ["Ines Duarte", "Porto"],
  ["Tom Becker", "Berlin"],
  ["Mina Solberg", "Oslo"],
  ["Joao Reis", "Lisbon"],
  ["Aisha Karim", "Leeds"],
  ["Leo Marchand", "Lyon"],
  ["Nora Lind", "Malmo"],
  ["Pavel Novak", "Brno"],
  ["Elena Conti", "Turin"],
] as const;

export const statuses = ["Paid", "Packed", "Shipped", "Refunded"] as const;
export type Status = (typeof statuses)[number];

export type Order = {
  id: string;
  customer: string;
  city: string;
  date: string;
  status: Status;
  items: { name: string; price: number; quantity: number }[];
  total: number;
};

export const orders: Order[] = (() => {
  const random = seeded(29);
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)] as T;
  return Array.from({ length: 42 }, (_, at) => {
    const [customer, city] = pick(customers);
    const first = Math.floor(random() * products.length);
    const items = Array.from({ length: 1 + Math.floor(random() * 3) }, (_, next) => {
      const { name, price } = products[(first + next) % products.length] as (typeof products)[0];
      return { name, price, quantity: 1 + Math.floor(random() * 3) };
    });
    // The newest are still being worked on, and the oldest have left.
    const status: Status =
      at < 5 ? "Paid" : at < 11 ? "Packed" : at % 13 === 0 ? "Refunded" : "Shipped";
    return {
      id: `SH-${2048 - at}`,
      customer,
      city,
      date: new Date(today - Math.floor(at / 6) * DAY).toISOString().slice(0, 10),
      status,
      items,
      total: items.reduce((total, { price, quantity }) => total + price * quantity, 0),
    };
  });
})();
