import { Grid } from '@react-three/drei';

export default function GridLines({ size = 60, spacing = 1 }) {
  return (
    <Grid
      position={[0, 0, -0.05]}
      args={[size, size]}
      cellSize={spacing}
      sectionSize={spacing * 5}
      infiniteGrid={false}
      fadeDistance={500}
      fadeStrength={0}
      cellColor="#222222"
      sectionColor="#444444"
      cellThickness={1}
      sectionThickness={1.5}
      rotation={[Math.PI / 2, 0, 0]}
    />
  );
}
