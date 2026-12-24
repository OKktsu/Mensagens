import { ATMOSPHERES, setAtmosphere, useAtmosphere } from "../../utils/atmosphere";
import { Modal } from "./Modal";

export function AtmosphereModal({ onClose }: { onClose: () => void }) {
  const current = useAtmosphere();

  return (
    <Modal title="Escolha a atmosfera" onClose={onClose}>
      <div className="atmospheres">
        {ATMOSPHERES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === current}
            onClick={() => setAtmosphere(item.id)}
          >
            <span className="atmosphere-preview" data-atmosphere={item.id} aria-hidden="true">
              <i /><i />
            </span>
            {item.name}
          </button>
        ))}
      </div>
      <p className="atmosphere-note">Só você vê a sua escolha. Ela fica salva neste aparelho.</p>
    </Modal>
  );
}
