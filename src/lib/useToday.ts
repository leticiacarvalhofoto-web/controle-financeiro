import { useEffect, useState } from 'react';
import { todayISO } from '../domain/dates';

/** Data de hoje que se atualiza ao voltar para o app e a cada minuto (o iPhone deixa o app suspenso por dias). */
export function useToday(): string {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const check = () => setToday(todayISO());
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    const id = window.setInterval(check, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      window.clearInterval(id);
    };
  }, []);
  return today;
}
