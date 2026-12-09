import { EilandKaart } from "@/components/EilandKaart";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center bg-sky-50 px-4 py-8 sm:py-12">
      <div className="w-full max-w-5xl">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-sky-950">
          Welkom op Studie-eilanden!
        </h1>
        <p className="mt-2 text-lg text-sky-800">
          Oefen je tentamenstof en strijd tegen je klasgenoten.
        </p>

        {/* Op de computer: brede kaart */}
        <div className="mt-8 hidden md:block">
          <EilandKaart indeling="breed" />
        </div>

        {/* Op de telefoon: lange kaart om naar beneden te scrollen */}
        <div className="mt-6 md:hidden">
          <EilandKaart indeling="smal" />
        </div>
      </div>
    </main>
  );
}
