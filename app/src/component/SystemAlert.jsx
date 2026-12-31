import { useEffect, useRef, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { closeAlert, currentAlert, subscribeAlerts } from "../services/alerts";
import "../assets/style/system-alert.css";

const icons = { success: CircleCheck, error: CircleAlert, info: Info, confirm: TriangleAlert };

export default function SystemAlert() {
  const item = useSyncExternalStore(subscribeAlerts, currentAlert);
  const dialog = useRef(null);

  useEffect(() => {
    if (!item) return;
    if (item.type !== "success") {
      const element = dialog.current;
      element.showModal();
      return () => element.close();
    }
    const timer = setTimeout(() => closeAlert(item.id), 4500);
    return () => clearTimeout(timer);
  }, [item]);

  if (!item) return null;
  const Icon = icons[item.type];
  const dismiss = () => closeAlert(item.id);
  if (item.type !== "success") {
    const confirmation = item.type === "confirm";
    const title = confirmation ? "Confirmar acção" : item.type === "error" ? "Ocorreu um erro" : "Atenção";
    return <dialog key={item.id} className="system-alert" data-type={item.type} ref={dialog} onCancel={dismiss}
      aria-labelledby="alert-title" aria-describedby="alert-message">
      <h2 id="alert-title"><Icon /> {title}</h2>
      <p id="alert-message">{item.message}</p>
      <div>
        <button onClick={dismiss}>{confirmation ? "Voltar" : "Entendi"}</button>
        {confirmation && <button onClick={() => closeAlert(item.id, true)}>Confirmar</button>}
      </div>
    </dialog>;
  }
  return <div key={item.id} className="system-alert" data-type={item.type}
    role="status">
    <Icon /><span>{item.message}</span>
    <button aria-label="Fechar aviso" onClick={dismiss}><X /></button>
  </div>;
}
