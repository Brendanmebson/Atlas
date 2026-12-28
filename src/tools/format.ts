import type { Format } from './types';

const numberWith = (digits: number) => (value: number): string =>
  value.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const formatValue = (value: number, format: Format): string => {
  switch (format) {
    case 'money':
      return numberWith(2)(value);
    case 'price':
      return numberWith(6)(value);
    case 'percent':
      return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
    case 'share':
      return `${value.toFixed(1)}%`;
    case 'number':
      return numberWith(4)(value);
    case 'coins':
      return numberWith(8)(value);
    case 'sats':
      return `${numberWith(0)(value)} sats`;
  }
};
