import { live } from './valleyBots';
const a = Array.from({ length: 20 }, (_, i) => live(i * 7919 + 1, 10, () => {}).overall[9]!); console.log(Math.min(...a), Math.max(...a), a.reduce((x, y) => x + y) / 20);
