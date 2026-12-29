import { extraerReserva } from '../reserva/extraer.js'
import CargarPdf from './CargarPdf.jsx'

const NECESARIOS = {
  nombre: 'el nombre',
  direccion: 'la dirección',
  fecha_entrada: 'la entrada',
  fecha_salida: 'la salida',
}

// Pasa a 'onDatos' lo que haya reconocido y la foto del alojamiento, si la hay.
function CargarReserva({ viaje, onDatos }) {
  return (
    <CargarPdf
      boton="Cargar reserva"
      ayuda="El PDF de Booking o Airbnb. Se lee en tu dispositivo y no se guarda."
      etiqueta="PDF de la reserva"
      necesarios={NECESARIOS}
      conFoto
      onPdf={(pdf) => {
        const datos = extraerReserva(pdf, viaje)
        onDatos(datos, pdf.foto)
        return datos
      }}
    />
  )
}

export default CargarReserva
