import { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Line } from '@react-three/drei';


const MOVES = [
  { dx: 1, dy: 2 }, { dx: 1, dy: -2 },
  { dx: -1, dy: 2 }, { dx: -1, dy: -2 },
  { dx: 2, dy: 1 }, { dx: 2, dy: -1 },
  { dx: -2, dy: 1 }, { dx: -2, dy: -1 }
];

const SPEED = 50; // Faster speed to fill grid
const MAX_POINTS = 20000; // Pre-allocated buffer size
const TAIL_LENGTH = 100; // Length of the thick active tail

// Grid bounds
export const GRID_HALF_SIZE = 30; // -30 to 30
export const TOTAL_SQUARES = (GRID_HALF_SIZE * 2 + 1) ** 2;

export default function Walker({ onProgress }: { onProgress?: (current: number, total: number) => void }) {
  // Refs for animation state
  const headPos = useRef(new THREE.Vector3(0, 0, 0));
  const targetPos = useRef(new THREE.Vector3(0, 0, 0));
  const isMoving = useRef(false);
  const isFinished = useRef(false);
  const [finished, setFinished] = useState(false);
  const moveStage = useRef<'idle' | 'elbow' | 'end'>('idle');
  
  // Current logical grid position
  const gridPos = useRef({ x: 0, y: 0 });
  const finalEndRef = useRef(new THREE.Vector3());
  
  // Track visited squares
  const visited = useRef(new Set<string>(["0,0"]));

  // Geometry refs
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  const pointsCount = useRef(2); // Start with 2 points (0,0,0) to avoid 1-point issues
  
  // State for the thick tail
  const [tailPoints, setTailPoints] = useState<THREE.Vector3[]>([]);

  // Pre-allocate buffers
  const positions = useMemo(() => {
    const arr = new Float32Array(MAX_POINTS * 3);
    // Initialize first two points at 0,0,0
    arr[0] = 0; arr[1] = 0; arr[2] = 0;
    arr[3] = 0; arr[4] = 0; arr[5] = 0;
    return arr;
  }, []);

  const colors = useMemo(() => {
    const arr = new Float32Array(MAX_POINTS * 3);
    // Initialize first color
    const c = new THREE.Color().setRGB(2, 0.6, 0.2);
    arr[0] = c.r; arr[1] = c.g; arr[2] = c.b;
    arr[3] = c.r; arr[4] = c.g; arr[5] = c.b;
    return arr;
  }, []);

  // Helper to get valid moves from a position
  const getValidMoves = (x: number, y: number, visitedSet: Set<string>) => {
    return MOVES.filter(m => {
      const nx = x + m.dx;
      const ny = y + m.dy;
      const inBounds = Math.abs(nx) <= GRID_HALF_SIZE && Math.abs(ny) <= GRID_HALF_SIZE;
      if (!inBounds) return false;
      return !visitedSet.has(`${nx},${ny}`);
    });
  };

  // Helper to get all valid neighbors (ignoring visited status)
  const getAllNeighbors = (x: number, y: number) => {
    return MOVES.filter(m => {
      const nx = x + m.dx;
      const ny = y + m.dy;
      return Math.abs(nx) <= GRID_HALF_SIZE && Math.abs(ny) <= GRID_HALF_SIZE;
    });
  };

  useFrame((state, delta) => {
    if (isFinished.current) return;

    // --- LOGIC UPDATE ---
    if (!isMoving.current) {
      // Check completion
      if (visited.current.size >= TOTAL_SQUARES) {
        console.log("Tour complete!");
        isFinished.current = true;
        
        // Final pass: Cool down all colors to white/grey
        if (geometryRef.current) {
          const count = pointsCount.current;
          const c = new THREE.Color();
          // Bright white/grey for finished state
          c.setHSL(0, 0, 0.8); 
          c.multiplyScalar(1.5); // Bloom boost
          
          for (let i = 0; i < count; i++) {
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
          }
          geometryRef.current.attributes.color.needsUpdate = true;
        }
        
        setTailPoints([]); // Remove thick tail
        setFinished(true); // Trigger re-render
        return;
      }

      const currentX = gridPos.current.x;
      const currentY = gridPos.current.y;
      
      // 1. Try to find unvisited moves
      const unvisitedMoves = getValidMoves(currentX, currentY, visited.current);
      
      let selectedMove;

      if (unvisitedMoves.length > 0) {
        // Warnsdorff's Rule
        const movesWithDegree = unvisitedMoves.map(move => {
          const nx = currentX + move.dx;
          const ny = currentY + move.dy;
          const degree = getValidMoves(nx, ny, visited.current).length;
          return { move, degree };
        });

        movesWithDegree.sort((a, b) => a.degree - b.degree);
        const minDegree = movesWithDegree[0].degree;
        const bestMoves = movesWithDegree.filter(m => m.degree === minDegree);
        selectedMove = bestMoves[Math.floor(Math.random() * bestMoves.length)].move;
      } else {
        // Stuck! Backtrack heuristic
        const allNeighbors = getAllNeighbors(currentX, currentY);
        const neighborsWithScore = allNeighbors.map(move => {
           const nx = currentX + move.dx;
           const ny = currentY + move.dy;
           const score = getValidMoves(nx, ny, visited.current).length;
           return { move, score };
        });
        
        neighborsWithScore.sort((a, b) => b.score - a.score);
        const maxScore = neighborsWithScore[0].score;
        const bestBacktrackMoves = neighborsWithScore.filter(m => m.score === maxScore);
        selectedMove = bestBacktrackMoves[Math.floor(Math.random() * bestBacktrackMoves.length)].move;
      }
      
      // Mark as visited
      const nextX = currentX + selectedMove.dx;
      const nextY = currentY + selectedMove.dy;
      visited.current.add(`${nextX},${nextY}`);
      
      if (onProgress) {
        onProgress(visited.current.size, TOTAL_SQUARES);
      }
      
      // Calculate elbow and end points
      let elbowDx = 0;
      let elbowDy = 0;
      
      if (Math.abs(selectedMove.dx) < Math.abs(selectedMove.dy)) {
        elbowDy = Math.sign(selectedMove.dy);
      } else {
        elbowDx = Math.sign(selectedMove.dx);
      }
      
      const elbow = new THREE.Vector3(currentX + elbowDx, currentY + elbowDy, 0);
      const end = new THREE.Vector3(currentX + selectedMove.dx, currentY + selectedMove.dy, 0);
      
      // Start moving
      targetPos.current.copy(elbow);
      finalEndRef.current.copy(end);
      
      moveStage.current = 'elbow';
      isMoving.current = true;
      
      // Add new point for the segment we are about to draw
      if (pointsCount.current < MAX_POINTS) {
        const idx = pointsCount.current * 3;
        positions[idx] = headPos.current.x;
        positions[idx + 1] = headPos.current.y;
        positions[idx + 2] = headPos.current.z;
        pointsCount.current++;
      }
    } else {
      // Move head towards target
      const step = SPEED * delta;
      const dist = headPos.current.distanceTo(targetPos.current);
      
      if (dist <= step) {
        headPos.current.copy(targetPos.current);
        
        if (moveStage.current === 'elbow') {
          targetPos.current.copy(finalEndRef.current);
          moveStage.current = 'end';
          
          // Add elbow point
          if (pointsCount.current < MAX_POINTS) {
            const idx = pointsCount.current * 3;
            positions[idx] = headPos.current.x;
            positions[idx + 1] = headPos.current.y;
            positions[idx + 2] = headPos.current.z;
            pointsCount.current++;
          }
        } else if (moveStage.current === 'end') {
          isMoving.current = false;
          moveStage.current = 'idle';
          
          gridPos.current.x = targetPos.current.x;
          gridPos.current.y = targetPos.current.y;
        }
      } else {
        const dir = new THREE.Vector3().subVectors(targetPos.current, headPos.current).normalize();
        headPos.current.add(dir.multiplyScalar(step));
      }
    }

    // --- RENDER UPDATE ---
    if (geometryRef.current) {
      // Update the last point to be the current head position
      const lastIdx = (pointsCount.current - 1) * 3;
      positions[lastIdx] = headPos.current.x;
      positions[lastIdx + 1] = headPos.current.y;
      positions[lastIdx + 2] = headPos.current.z;

      geometryRef.current.attributes.position.needsUpdate = true;
      geometryRef.current.setDrawRange(0, pointsCount.current);
      
      // Update colors
      const colorAttr = geometryRef.current.attributes.color;
      if (colorAttr) {
        const count = pointsCount.current;
        const c = new THREE.Color();
        
        for (let i = 0; i < count; i++) {
          const freshness = i / Math.max(count, 1);
          
          // Brighter colors for history
          if (freshness > 0.98) {
             c.setRGB(4, 1.2, 0.4); // Super Hot tip
          } else if (freshness > 0.9) {
             c.setRGB(2, 2, 2); // Cooling (White hot)
          } else {
             // Make old trail visible and glowing
             // Use a base grey but boost it so bloom picks it up
             const lightness = 0.5 + 0.5 * freshness;
             c.setHSL(0, 0, lightness);
             // Boost intensity for bloom
             c.multiplyScalar(1.5); 
          }
          
          colors[i * 3] = c.r;
          colors[i * 3 + 1] = c.g;
          colors[i * 3 + 2] = c.b;
        }
        colorAttr.needsUpdate = true;
      }

      // Update tail points for the thick line
      // Extract the last N points from the buffer
      const tail: THREE.Vector3[] = [];
      const startIdx = Math.max(0, pointsCount.current - TAIL_LENGTH);
      for (let i = startIdx; i < pointsCount.current; i++) {
        tail.push(new THREE.Vector3(
          positions[i * 3],
          positions[i * 3 + 1],
          positions[i * 3 + 2]
        ));
      }
      setTailPoints(tail);
    }
  });

  return (
    <>
      {/* Efficient History Line (Thin but Glowing) */}
      <line>
        <bufferGeometry ref={geometryRef}>
          <bufferAttribute
            attach="attributes-position"
            count={MAX_POINTS}
            array={positions}
            itemSize={3}
            usage={THREE.DynamicDrawUsage}
          />
          <bufferAttribute
            attach="attributes-color"
            count={MAX_POINTS}
            array={colors}
            itemSize={3}
            usage={THREE.DynamicDrawUsage}
          />
        </bufferGeometry>
        <lineBasicMaterial vertexColors linewidth={1} toneMapped={false} transparent opacity={1.0} />
      </line>
      
      {/* Thick Active Tail */}
      {!finished && tailPoints.length > 1 && (
        <Line
          points={tailPoints}
          color={[4, 1.2, 0.4]} // Super bright orange
          lineWidth={4}
          toneMapped={false}
        />
      )}
      
      {/* Glowing Head */}
      <mesh position={headPos.current} castShadow>
        <sphereGeometry args={[0.35, 32, 32]} />
        <meshBasicMaterial color={finished ? [2, 2, 2] : [4, 1.2, 0.4]} toneMapped={false} />
        <pointLight intensity={20} distance={25} color={finished ? "white" : "#ff8800"} decay={1.5} castShadow />
      </mesh>
    </>
  );
}
