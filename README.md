# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Los asteroides disparan proyectiles hacia la nave, y al destruirlos pueden aparecer power-ups de velocidad o escudo. Periódicamente también cruza el campo una estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |

## Puntuación

| Asteroide      | Puntos |
| -------------- | ------ |
| Grande         | 20     |
| Mediano        | 50     |
| Pequeño        | 100    |
| Estrella fugaz | 150    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Proyectiles enemigos: los asteroides disparan periódicamente hacia la nave (con más frecuencia en niveles avanzados)
- Power-up de velocidad: se suelta al destruir asteroides y duplica la aceleración de la nave durante 5 segundos
- Power-up de escudo: se suelta al destruir asteroides y protege de los proyectiles enemigos durante 5 segundos sin quitar vidas (no protege de asteroides)
- Estrella fugaz: aparece cada 6 segundos, cruza el campo a gran velocidad y desaparece a los 4 segundos sin fragmentarse
