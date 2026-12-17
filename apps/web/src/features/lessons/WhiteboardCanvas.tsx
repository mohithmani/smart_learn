import type { WhiteboardScene } from '@focusly/shared';

interface WhiteboardCanvasProps {
  scene: WhiteboardScene;
}

/**
 * Renders validated WhiteboardScene JSON as pure declarative SVG primitives
 * (shapes, arrows, text, equations). Never executes arbitrary code.
 */
export function WhiteboardCanvas({ scene }: WhiteboardCanvasProps) {
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-3">
      <figcaption className="mb-2 text-xs font-semibold text-slate-700">{scene.title}</figcaption>
      <div className="overflow-x-auto">
        <svg
          role="img"
          aria-label={scene.title}
          viewBox={`0 0 ${scene.width} ${scene.height}`}
          className="w-full max-w-full rounded-lg border border-slate-100 bg-slate-50"
        >
          <defs>
            <marker
              id="wb-arrowhead"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#334155" />
            </marker>
          </defs>

          {scene.elements.map((el) => {
            if (el.kind === 'rect') {
              return (
                <g key={el.id}>
                  <rect
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rx={8}
                    fill={el.fill}
                    stroke={el.stroke}
                    strokeWidth={2}
                  />
                  {el.label && (
                    <text
                      x={el.x + el.width / 2}
                      y={el.y + el.height / 2 + 4}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="600"
                      fill="#0f172a"
                    >
                      {el.label}
                    </text>
                  )}
                </g>
              );
            }

            if (el.kind === 'circle') {
              return (
                <g key={el.id}>
                  <circle
                    cx={el.cx}
                    cy={el.cy}
                    r={el.r}
                    fill={el.fill}
                    stroke={el.stroke}
                    strokeWidth={2}
                  />
                  {el.label && (
                    <text
                      x={el.cx}
                      y={el.cy + 4}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="600"
                      fill="#0f172a"
                    >
                      {el.label}
                    </text>
                  )}
                </g>
              );
            }

            if (el.kind === 'arrow') {
              return (
                <g key={el.id}>
                  <line
                    x1={el.x1}
                    y1={el.y1}
                    x2={el.x2}
                    y2={el.y2}
                    stroke={el.stroke}
                    strokeWidth={2}
                    markerEnd="url(#wb-arrowhead)"
                  />
                  {el.label && (
                    <text
                      x={(el.x1 + el.x2) / 2}
                      y={(el.y1 + el.y2) / 2 - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#334155"
                    >
                      {el.label}
                    </text>
                  )}
                </g>
              );
            }

            if (el.kind === 'equation') {
              return (
                <text
                  key={el.id}
                  x={el.x}
                  y={el.y}
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                  fontSize="14"
                  fontWeight="600"
                  fill="#1d4ed8"
                >
                  {el.expression}
                </text>
              );
            }

            return (
              <text key={el.id} x={el.x} y={el.y} fontSize="13" fill="#0f172a">
                {el.content}
              </text>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}
