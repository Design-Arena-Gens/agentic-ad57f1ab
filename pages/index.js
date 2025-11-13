import Head from "next/head";
import Scene from "../components/Scene";

export default function Home() {
  return (
    <>
      <Head>
        <title>Sunny Day ? Harm & Ahad</title>
        <meta name="description" content="Cinematic, peaceful sunny day scene with birds and breeze." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Scene />
    </>
  );
}
