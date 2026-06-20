import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ESSAYS } from '../data/essays'

gsap.registerPlugin(ScrollTrigger)

const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(24, window.innerWidth / window.innerHeight, 0.001, 50)
camera.position.set(0, 0.05, 0.80)
camera.lookAt(0, -0.05, 0)

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.outputColorSpace = THREE.SRGBColorSpace
document.getElementById('shelf')!.appendChild(renderer.domElement)

// Low ambient keeps the spine face from being flat-lit so the rim contrast reads
scene.add(new THREE.AmbientLight(0xffffff, 0.2))
// Key light steeply above (large Y, small Z component) — illuminates the top/cover face
// strongly while leaving the spine face comparatively dark, creating a bright rim where
// the two faces meet at the top edge
const sun = new THREE.DirectionalLight(0xfff8f0, 2.8)
sun.position.set(0.3, 2.5, 0.4)
scene.add(sun)

;(function render() {
  requestAnimationFrame(render)
  renderer.render(scene, camera)
})()

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

const N = ESSAYS.length
const BOOK_SPACING = 0.09
const SCROLL_PER_BOOK = 800

// Three.js Euler 'XYZ' order = Rx * Ry * Rz (intrinsic, not extrinsic).
// Desired pose: spine toward camera (+Z), front cover facing UP (+Y), height horizontal.
//   M = [[0,-1,0],[0,0,-1],[1,0,0]]
//   Solved: x = +π/2, y = 0, z = +π/2
//   local +X (spine) → world +Z, front cover (local -Z) → world +Y (up)
//   Height (local +Y) → world -X — spine text reads upside-down until fixed at GLB level
const FLAT_X = Math.PI / 2
const FLAT_Z = Math.PI / 2

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

const tl = gsap.timeline({
  scrollTrigger: {
    trigger: '#shelf',
    start: 'top top',
    end: `+=${N * SCROLL_PER_BOOK}`,
    pin: true,
    scrub: 1,
  },
})

new GLTFLoader().load('/models/master/book_master.glb', (gltf) => {
  const src = gltf.scene
  const size = new THREE.Box3().setFromObject(src).getSize(new THREE.Vector3())
  const scale = 0.30 / Math.max(size.x, size.y, size.z)

  const group = new THREE.Group()
  scene.add(group)

  const meshToEssay = new Map<THREE.Object3D, typeof ESSAYS[number]>()

  ESSAYS.forEach((essay, i) => {
    const book = src.clone()
    book.scale.setScalar(scale)

    const wrapper = new THREE.Group()
    wrapper.position.y = -i * BOOK_SPACING
    wrapper.rotation.set(FLAT_X, 0, FLAT_Z)
    wrapper.add(book)
    group.add(wrapper)

    book.traverse(child => {
      if (child instanceof THREE.Mesh) meshToEssay.set(child, essay)
    })
  })

  tl.to(group.position, { y: (N - 1) * BOOK_SPACING, ease: 'none', duration: N }, 0)

  const targets = [...meshToEssay.keys()]

  function updatePointer(e: MouseEvent) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1
  }

  renderer.domElement.addEventListener('mousemove', (e) => {
    updatePointer(e)
    raycaster.setFromCamera(pointer, camera)
    renderer.domElement.style.cursor =
      raycaster.intersectObjects(targets).length ? 'pointer' : 'default'
  })

  renderer.domElement.addEventListener('click', (e) => {
    updatePointer(e)
    raycaster.setFromCamera(pointer, camera)
    const hits = raycaster.intersectObjects(targets)
    if (hits.length) {
      window.location.href = '/read/'
    }
  })
})
