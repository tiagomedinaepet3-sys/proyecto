import { useEffect, useRef, useState } from "react";
import * as tmImage from "@teachablemachine/image";

const MODEL_URL =
  "https://teachablemachine.withgoogle.com/models/https://teachablemachine.withgoogle.com/models/[...]/";

export default function TeachableMachine() {
  const webcamContainer = useRef(null);
  const webcamRef = useRef(null);
  const modelRef = useRef(null);
  const animationRef = useRef(null);

  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");

  async function startCamera() {
    try {
      setLoading(true);
      setError("");

      // Cargar el modelo
      const model = await tmImage.load(
        MODEL_URL + "model.json",
        MODEL_URL + "metadata.json"
      );

      modelRef.current = model;

      // Crear la cámara
      const webcam = new tmImage.Webcam(
        300,
        300,
        true
      );

      await webcam.setup();
      await webcam.play();

      webcamRef.current = webcam;

      // Mostrar la cámara
      webcamContainer.current.innerHTML = "";
      webcamContainer.current.appendChild(webcam.canvas);

      setActive(true);
      setLoading(false);

      // Iniciar reconocimiento
      loop();

    } catch (err) {
      console.error(err);
      setError("No se pudo iniciar la cámara o cargar el modelo.");
      setLoading(false);
      stopCamera();
    }
  }

  async function loop() {
    const webcam = webcamRef.current;
    const model = modelRef.current;

    if (!webcam || !model) return;

    webcam.update();

    const result = await model.predict(webcam.canvas);

    setPredictions(result);

    animationRef.current =
      requestAnimationFrame(loop);
  }

  function stopCamera() {
    cancelAnimationFrame(animationRef.current);

    if (webcamRef.current) {
      webcamRef.current.stop();
      webcamRef.current = null;
    }

    modelRef.current = null;

    if (webcamContainer.current) {
      webcamContainer.current.innerHTML = "";
    }

    setPredictions([]);
    setActive(false);
  }

  useEffect(() => {
    return () => {
      cancelAnimationFrame(animationRef.current);

      if (webcamRef.current) {
        webcamRef.current.stop();
      }
    };
  }, []);

  return (
    <div>
      <h2>Reconocimiento con IA</h2>

      <button
        onClick={active ? stopCamera : startCamera}
        disabled={loading}
      >
        {loading
          ? "Cargando..."
          : active
          ? "Detener cámara"
          : "Iniciar reconocimiento"}
      </button>

      {error && <p>{error}</p>}

      <div ref={webcamContainer} />

      <h3>Resultados:</h3>

      {predictions.map((item, index) => (
        <p key={index}>
          {item.className}:{" "}
          {(item.probability * 100).toFixed(2)}%
        </p>
      ))}
    </div>
  );
}
