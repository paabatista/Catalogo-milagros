import FlowerCursor from './FlowerCursor'

export default function Background() {
  return (
    <>
      <div className="bg-scene" aria-hidden="true">
        <div className="bg-blob b1" />
        <div className="bg-blob b2" />
        <div className="bg-blob b3" />
        <div className="bg-blob b4" />
        <div className="bg-grain" />
      </div>
      <FlowerCursor />
    </>
  )
}
