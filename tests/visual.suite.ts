import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { check } from './harness.utils'
import { walk } from '../src/visual/walk'

export function runVisualInvariants() {
  function setup(){
    const camera=new PerspectiveCamera(60,16/9)
    const controller=walk(camera,{} as HTMLCanvasElement,new EventTarget())
    const tick=(hz=60,seconds=1)=>{
      for(let i=0;i<hz*seconds;i++)controller.move(1/hz,i/hz)
      return controller.position()
    }
    return {controller,tick}
  }
  check('Anle: gate and alley framing is repeatable at 1.58 m',()=>{
    const {controller,tick}=setup()
    controller.shot('alley')
    assert.deepEqual(tick(),{x:.6,y:1.58,z:-16.2,yaw:.33,pitch:-.18})
    controller.shot('gate')
    assert.deepEqual(tick(),{x:0,y:1.58,z:0,yaw:0,pitch:0})
  })
  check('Anle: W reaches the alley in ten seconds, reverse remains available',()=>{
    for(const hz of [24,60,144]){
      const {controller,tick}=setup()
      controller.press('w')
      const end=tick(hz,10)
      assert.ok(end.z<=-16.1 && end.z>=-16.28 && Math.abs(end.x)<=.94)
      controller.hold(true)
      controller.press('s')
      assert.equal(tick().z,end.z)
      controller.hold(false)
      controller.press('s')
      assert.ok(tick().z> -15)
    }
  })
  check('Anle: side movement stays behind curbs and M does not jump',()=>{
    const {controller,tick}=setup()
    controller.press('m')
    assert.equal(tick().z,0)
    controller.press('d')
    assert.ok(tick(60,3).x<=2.61)
    controller.shot('alley');controller.press('d')
    assert.ok(tick(60,3).x<=.94)
  })
}

