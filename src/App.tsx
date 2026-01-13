import { BDUIRenderer } from '@ok/bdui-renderer'
import { tree } from '@/example.ts'

function App() {
  return (
    <div>
      <BDUIRenderer {...tree} />
    </div>
  )
}

export default App
