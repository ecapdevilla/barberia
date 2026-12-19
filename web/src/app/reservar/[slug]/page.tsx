"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { bogotaNow } from "@/lib/utils";

type Org = { id: string; nombre: string; slug: string; telefono?: string; direccion?: string };
type Barbero = { id: string; nombre: string; color: string; activo: boolean };
type Servicio = { id: string; nombre: string; precio: number; duracion: number; activo: boolean };

const SLOT_MIN = 30;
const START_HOUR = 9;
const END_HOUR = 20;

function toMin(hhmm: string) { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; }
function toHHMM(min: number) { return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`; }
function fmtMoney(n: number) { return "$" + Number(n).toLocaleString("es-CO"); }

export default function ReservarPage() {
  const params = useParams();
  const slug = (params?.slug as string) || "";
  const { fecha: hoy, minutos: ahoraMin } = bogotaNow();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [org, setOrg] = useState<Org | null>(null);
  const [barberos, setBarberos] = useState<Barbero[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);

  const [servicioId, setServicioId] = useState("");
  const [barberoId, setBarberoId] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [ocupados, setOcupados] = useState<{ hora: string; hora_fin: string }[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ barbero: string; servicio: string; fecha: string; hora: string; hora_fin: string } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const res = await fetch(`/api/reservar/info?slug=${encodeURIComponent(slug)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Barbería no encontrada.");
        setOrg(data.org);
        setBarberos(data.barberos ?? []);
        setServicios(data.servicios ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al cargar.");
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  const servicio = servicios.find((s) => s.id === servicioId);

  // Cargar slots ocupados cuando cambia barbero o fecha
  useEffect(() => {
    if (!slug || !barberoId || !fecha) {
      setOcupados([]);
      return;
    }
    (async () => {
      try {
        const res = await fetch(`/api/reservar/slots?slug=${encodeURIComponent(slug)}&barbero_id=${barberoId}&fecha=${fecha}`);
        const data = await res.json();
        if (res.ok) setOcupados(data.ocupados ?? []);
      } catch {
        setOcupados([]);
      }
    })();
  }, [slug, barberoId, fecha]);

  // slots disponibles
  const slots: string[] = [];
  if (fecha && barberoId && servicio) {
    const duracion = servicio.duracion;
    const esHoy = fecha === hoy;
    for (let h = START_HOUR; h < END_HOUR; h++) {
      for (let m = 0; m < 60; m += SLOT_MIN) {
        const slotMin = h * 60 + m;
        const endSlot = slotMin + duracion;
        if (endSlot <= END_HOUR * 60) {
          const slotStr = toHHMM(slotMin);
          // verificar overlap con ocupados
          const overlap = ocupados.some((o) => {
            const os = toMin(o.hora);
            const oe = toMin(o.hora_fin);
            return slotMin < oe && endSlot > os;
          });
          const yaPaso = esHoy && slotMin <= ahoraMin;
          if (!overlap && !yaPaso) slots.push(slotStr);
        }
      }
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicioId || !barberoId || !fecha || !hora || !nombre.trim() || !telefono.trim()) {
      setSubmitError("Completa todos los campos.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/reservar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          barbero_id: barberoId,
          servicio_id: servicioId,
          fecha,
          hora,
          nombre: nombre.trim(),
          telefono: telefono.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "No se pudo reservar.");
      setSuccess({
        barbero: data.barbero,
        servicio: data.servicio,
        fecha: data.fecha,
        hora: data.hora,
        hora_fin: data.hora_fin,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Error al reservar.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div role="main" className="u1mczido">
        <div className="u17a6gy7">
          <div className="u1jxxgio">
            <div aria-hidden="true" className="uyra5t5" />
            <div aria-hidden="true" className="u1cs8w82" />
          </div>
          <div aria-hidden="true" className="u11yjvwm">
            <div className="u1onjx6t" />
            <div className="u1uv5lb8" />
            <div className="uascpvu" />
            <div className="u1uv5lb8" />
            <div className="u8mt6nb" />
            <div className="u1uv5lb8" />
            <div className="u1b1fsm1" />
          </div>
          <p role="status" className="u18riq3h">Cargando...</p>
        </div>
      </div>
    );
  }

  if (error || !org) {
    return (
      <div role="main" className="u1fjugaj">
        <div className="u1o3hu1o">
          <h1 className="uv7bcyz">Barbería no encontrada</h1>
          <p className="u1ww2xn">{error || "Verifica el enlace."}</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div role="main" className="u1fjugaj">
        <div className="u1dtl833">
          <div className="u1p41mgi">✅</div>
          <h1 className="u1v0b03z">¡Cita agendada!</h1>
          <p className="ujwfu09">
            Tu cita en <strong>{org.nombre}</strong> ha sido registrada.
          </p>
          <div className="u1k9g5dy">
            <div className="u18ja87w"><strong>Servicio:</strong> {success.servicio}</div>
            <div className="u18ja87w"><strong>Barbero:</strong> {success.barbero}</div>
            <div className="u18ja87w"><strong>Fecha:</strong> {success.fecha}</div>
            <div><strong>Hora:</strong> {success.hora} – {success.hora_fin}</div>
          </div>
          <p className="u1xyem7z">
            Recibirás confirmación del equipo. Si necesitas cancelar, comunícate con la barbería.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div role="main" className="u1mczido">
      <div className="u17a6gy7">
        <div className="u1jxxgio">
          <h1 className="uw4rbhp">{org.nombre}</h1>
          <p className="uhi4gfx">Reserva tu cita en línea</p>
          {org.direccion && <p className="un7vzz0">{org.direccion}</p>}
        </div>

        <form onSubmit={submit} className="u1pckmpi">
          <div className="u7bzhch">
            <label htmlFor="reserva-servicio" className="u1oku8rk">Servicio</label>
            <select
              id="reserva-servicio"
              value={servicioId}
              onChange={(e) => { setServicioId(e.target.value); setHora(""); }}
              className="uufxsow"
            >
              <option value="">Selecciona un servicio</option>
              {servicios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} — {fmtMoney(s.precio)} ({s.duracion} min)
                </option>
              ))}
            </select>
          </div>

          <div className="u7bzhch">
            <label htmlFor="reserva-barbero" className="u1oku8rk">Barbero</label>
            <select
              id="reserva-barbero"
              value={barberoId}
              onChange={(e) => { setBarberoId(e.target.value); setHora(""); }}
              className="uufxsow"
            >
              <option value="">Selecciona un barbero</option>
              {barberos.map((b) => (
                <option key={b.id} value={b.id}>{b.nombre}</option>
              ))}
            </select>
          </div>

          <div className="u7bzhch">
            <label htmlFor="reserva-fecha" className="u1oku8rk">Fecha</label>
            <input
              id="reserva-fecha"
              type="date"
              min={hoy}
              value={fecha}
              onChange={(e) => { setFecha(e.target.value); setHora(""); }}
              className="uufxsow"
            />
          </div>

          {fecha && barberoId && servicioId && (
            <div className="u7bzhch">
              <label className="u1oku8rk">Hora disponible</label>
              <div className="um0u6y7">
                {slots.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setHora(s)}
                    className={"time-slot-btn" + (hora === s ? " selected" : "")}
                  >
                    {s}
                  </button>
                ))}
                {slots.length === 0 && <span className="u1bjf0g2">Sin horarios disponibles para este día.</span>}
              </div>
            </div>
          )}

          <div className="u7bzhch">
            <label htmlFor="reserva-nombre" className="u1oku8rk">Tu nombre</label>
            <input
              id="reserva-nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Juan Pérez"
              className="uufxsow"
            />
          </div>

          <div className="u7bzhch">
            <label htmlFor="reserva-telefono" className="u1oku8rk">Tu teléfono</label>
            <input
              id="reserva-telefono"
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="300 123 4567"
              className="uufxsow"
            />
          </div>

          {submitError && (
            <div className="u1t3c60p">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !hora}
            className={"submit-reserva" + (submitting ? " submitting" : "")}
          >
            {submitting ? "Reservando..." : "Reservar cita"}
          </button>
        </form>

        <p className="ukv190f">
          {org.nombre} · Reservas en línea ·{" "}
          <a href="/privacidad" className="u13ulz2k">
            Política de privacidad
          </a>
        </p>
      </div>
    </div>
  );
}
