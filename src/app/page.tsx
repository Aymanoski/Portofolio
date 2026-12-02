import Navbar from "@/components/Navbar";
import Hud from "@/components/Hud";
import PointCloud from "@/components/PointCloud";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Projects from "@/components/sections/Projects";
import Experience from "@/components/sections/Experience";
import Skills from "@/components/sections/Skills";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <a href="#research" className="btn btn-laser fixed left-4 top-4 z-[70] -translate-y-24 focus:translate-y-0">
        Skip to the work
      </a>
      <PointCloud />
      <Hud />
      <Navbar />
      <main className="relative z-10 overflow-x-clip">
        <Hero />
        <About />
        <Projects />
        <Experience />
        <Skills />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
