import { useLiaHighlight } from "@/lib/useLiaHighlight";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { accessQuery } from "@/lib/access";
import { useRouterState } from "@tanstack/react-router";
import { X, Volume2, VolumeX, RotateCcw } from "lucide-react";
import { InstallAppButton } from "@/components/InstallAppButton";
import { createPortal } from "react-dom";

const hints = [
  { match: /^\/(auth|login)(\/|$)/, title: "COMO ACESSAR O SITE", message: "Bem-vindo à Netinho Auto Parts!\n\nEntre pelo Google ou receba seu acesso por e-mail.\n\nClique em Baixar App para acessar diretamente pelo celular!\n\nSe precisa de ajuda, clique na sua foto no rodapé e selecione a Ajuda da página onde estiver.\n\ne mais, em sua foto você pode baixar catálogos, formulários e documentos, através do ícone de downloads\n\nQue Deus abençoe seu dia e seus negócios!" },
  { match: /^\/$/, title: "Escolha seu perfil", message: "Visitante: consulta informações públicas. Vendedor: atende seus clientes e pedidos. Representante: acompanha sua equipe. Administrador: gerencia o sistema. Para acessar perfis avançados, clique em Solicitar acesso abaixo do perfil desejado. Aguarde a liberação pelo administrador." },
  { match: /catalogo|catálogo/, title: "AJUDA - CATÁLOGO DE PEÇAS", message: "Catálogo!\n\nNa lupa você pesquisa pela peça, marca ou modelo do veículo.\n\nAtravés dos filtros, selecione o catálogo, a categoria, a marca e depois o modelo.\n\nAs quantidades disponíveis aparecem abaixo de cada opção.\n\nDepois clique no carrinho para adicioná-la ao pedido!\n\nQue automaticamente vai para a tela de confirmação do pedido." },
  { match: /clientes/, title: "Clientes", message: "Busque o cliente antes de cadastrar. Vendedores acessam sua carteira; representantes acompanham sua equipe, conforme autorização." },
  { match: /\/pedidos\/relatorio\/?$/, title: "AJUDA - MINHAS VENDAS", message: "Aqui você acompanha suas vendas e comissões!\n\nSelecione o período e o cliente, ou veja todos!\n\nNa faixa vermelha, confira o total vendido, e logo abaixo, sua comissão estimada.\n\nQuer mais detalhes? É só clicar no pedido!" },
  { match: /^\/pedidos(?:\/|$)/, title: "AJUDA - MINHAS VENDAS", message: "Aqui você acompanha suas vendas e comissões!\n\nSelecione o período e o cliente, ou veja todos!\n\nNa faixa vermelha, confira o total vendido, e logo abaixo, sua comissão estimada.\n\nQuer mais detalhes? É só clicar no pedido!" },
  { match: /^\/pedido\/?$/, title: "AJUDA - FAZER PEDIDO", message: "Fazendo o pedido!\n\nNo Catálogo, escolha as peças e adicione ao carrinho!\n\nDepois, selecione o cliente e a condição de pagamento.\n\nConfira os itens e valores na faixa vermelha.\n\nTudo certinho? Clique em Enviar Pedido!\n\nA Netinho recebe seu pedido, e você uma cópia por e-mail!\n\nBoas vendas e que seu dia seja abençoado!" },
  { match: /ofertas|promoc/, title: "Promoções", message: "Confira o código e a aplicação da peça. Toque em Comprar para continuar, caso tenha autorização para vendas." },
  { match: /admin/, title: "Administração", message: "Gerencie usuários, permissões e operações conforme seu acesso de administrador." },
  { match: /representante|vendedores/, title: "Representantes", message: "Informe sua cidade e estado para localizar o representante que atende sua região." },
  { match: /distribuidoras/, title: "Distribuidoras", message: "Consulte as distribuidoras disponíveis e suas informações autorizadas." },
  { match: /transportadoras/, title: "Transportadoras", message: "Consulte as transportadoras cadastradas e os dados disponíveis para seu perfil." },
];

export function NetinhoAssistant() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: access } = useQuery({ ...accessQuery, enabled: pathname === "/" });
  const isAuth = /^\/(auth|login)(\/|$)/.test(pathname);
  const fixedAtFooter = true;
  const [footerOffset, setFooterOffset] = useState(66);
  useEffect(() => {
    if (isAuth) return;
    const footer = document.querySelector<HTMLElement>(".mobile-nav");
    if (!footer) return;
    const update = () => setFooterOffset(Math.max(0, window.innerHeight - footer.getBoundingClientRect().top));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(footer);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("resize", update); window.removeEventListener("scroll", update); };
  }, [pathname, isAuth]);
  const [coverOffset, setCoverOffset] = useState<number | null>(null);
  useEffect(() => {
    if (pathname !== "/") { setCoverOffset(null); return; }
    const cover = document.querySelector<HTMLElement>(".home-cover-anchor");
    if (!cover) return;
    const update = () => setCoverOffset(window.innerHeight - cover.getBoundingClientRect().bottom);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(cover);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("resize", update); window.removeEventListener("scroll", update); };
  }, [pathname]);
  const [loginCoverOffset, setLoginCoverOffset] = useState(0);
  useEffect(() => {
    if (!isAuth) return;
    const update = () => {
      const cover = document.querySelector<HTMLElement>(".welcome-auth-stage .welcome-art-frame");
      if (cover) setLoginCoverOffset(window.innerHeight - cover.getBoundingClientRect().bottom);
    };
    update();
    const observer = new ResizeObserver(update);
    const cover = document.querySelector<HTMLElement>(".welcome-auth-stage .welcome-art-frame");
    if (cover) observer.observe(cover);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("resize", update); window.removeEventListener("scroll", update); };
  }, [isAuth]);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ id: number; startX: number; startY: number; x: number; y: number; moved: boolean } | null>(null);
  const ignoreClickRef = useRef(false);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("netinho-lia-position");
      if (saved) {
        const value = JSON.parse(saved);
        if (Number.isFinite(value.x) && Number.isFinite(value.y)) setPosition({ x: Math.max(10, Math.min(90, value.x)), y: Math.max(10, Math.min(90, value.y)) });
      }
    } catch { /* posição padrão */ }
  }, []);
  const onDragStart = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = position?.x ?? ((rect.left + rect.width / 2) / window.innerWidth) * 100;
    const y = position?.y ?? ((rect.top + rect.height / 2) / window.innerHeight) * 100;
    dragRef.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x, y, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onDragMove = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    const halfX = Math.min(45, (event.currentTarget.offsetWidth / 2 + 8) / window.innerWidth * 100);
    const halfY = Math.min(45, (event.currentTarget.offsetHeight / 2 + 8) / window.innerHeight * 100);
    setPosition({ x: Math.max(halfX, Math.min(100 - halfX, drag.x + dx / window.innerWidth * 100)), y: Math.max(halfY, Math.min(100 - halfY, drag.y + dy / window.innerHeight * 100)) });
  };
  const onDragEnd = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.moved) {
      ignoreClickRef.current = true;
      const halfX = Math.min(45, (event.currentTarget.offsetWidth / 2 + 8) / window.innerWidth * 100);
      const halfY = Math.min(45, (event.currentTarget.offsetHeight / 2 + 8) / window.innerHeight * 100);
      const finalPosition = {
        x: Math.max(halfX, Math.min(100 - halfX, drag.x + (event.clientX - drag.startX) / window.innerWidth * 100)),
        y: Math.max(halfY, Math.min(100 - halfY, drag.y + (event.clientY - drag.startY) / window.innerHeight * 100)),
      };
      setPosition(finalPosition);
      try { window.localStorage.setItem("netinho-lia-position", JSON.stringify(finalPosition)); } catch { /* armazenamento indisponível */ }
    }
    dragRef.current = null;
  };
  const [open, setOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [boundaryIndex, setBoundaryIndex] = useState<number | null>(null);
  const [activeAudio, setActiveAudio] = useState<HTMLAudioElement | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const loginAudioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    window.speechSynthesis?.cancel();
    loginAudioRef.current?.pause();
    loginAudioRef.current = null;
    speechRef.current = null;
    setSpeaking(false);
    setOpen(false);
    return () => { window.speechSynthesis?.cancel(); loginAudioRef.current?.pause(); };
  }, [pathname, isAuth]);
  // As ajudas das páginas internas ficam desativadas até a nova gravação.
  const hidden = /^\/callback(\/|$)/.test(pathname) || !isAuth;
  const hint = hints.find((item) => item.match.test(pathname));
  const greeting = pathname === "/" ? "Clicando na sua foto, você pode baixar seu cartão de visita, catálogos, flyers, formulários e outros, através do ícone de downloads.\n\nE lembre-se! Para fazer pedidos e vendas, você precisa ter status de Vendedor ou Representante.\n\nUse os atalhos do rodapé para navegar com mais facilidade.\n\nE se precisar de ajuda, é só clicar no WhatsApp, logo acima da sua foto." : hint?.message ?? "Use as opções desta página conforme as permissões do seu perfil. Se precisar de acesso adicional, solicite ao administrador.";
  const speechRefLatest = useRef<() => void>(() => {});
  const helpRequestInProgress = useRef(false);
  const speak = () => {
    const audioPath = isAuth ? "/audio/lia/lia-login.mp3?v=20261104-1" : pathname === "/" ? "/audio/lia/lia-inicial.mp3?v=20261105-1" : /catalogo|catálogo/.test(pathname) ? "/audio/lia/lia-catalogo.mp3?v=20261105-1" : /^\/pedidos(?:\/|$)/.test(pathname) ? "/audio/lia/lia-minhas%20vendas.mp3?v=20261103-3" : /^\/pedido\/?$/.test(pathname) ? "/audio/lia/lia-fazer%20pedido.mp3?v=20261103-3" : null;
    // Parar qualquer locução anterior antes de iniciar a orientação desta página.
    loginAudioRef.current?.pause();
    loginAudioRef.current = null;
    window.speechSynthesis?.cancel();
    speechRef.current = null;
    setSpeaking(false);
    setBoundaryIndex(null);
    setActiveAudio(null);
    const readText = () => {
      if (!("speechSynthesis" in window)) return;
      const utterance = new SpeechSynthesisUtterance(greeting);
      utterance.lang = "pt-BR";
      utterance.rate = 0.94;
      const voice = window.speechSynthesis.getVoices().find(v => /^pt-BR$/i.test(v.lang) && /fem|maria|luciana|francisca/i.test(v.name))
        ?? window.speechSynthesis.getVoices().find(v => /^pt/i.test(v.lang));
      if (voice) utterance.voice = voice;
      utterance.onboundary = (event) => { if (speechRef.current === utterance) setBoundaryIndex(event.charIndex); };
      utterance.onend = () => { if (speechRef.current === utterance) { speechRef.current = null; setSpeaking(false); } };
      utterance.onerror = () => { if (speechRef.current === utterance) { speechRef.current = null; setSpeaking(false); } };
      speechRef.current = utterance;
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    };
    if (!audioPath) { readText(); return; }
    const audio = new Audio(audioPath);
    audio.loop = false; // A locução deve tocar uma única vez por solicitação do usuário.
    audio.autoplay = false;
    loginAudioRef.current = audio;
    setActiveAudio(audio);
    audio.onended = () => {
      if (loginAudioRef.current !== audio) return;
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      loginAudioRef.current = null;
      setActiveAudio(null);
      setSpeaking(false);
      setBoundaryIndex(null);
    };
    audio.onerror = () => { if (loginAudioRef.current === audio) { loginAudioRef.current = null; setActiveAudio(null); readText(); } };
    void audio.play().then(() => {
      if (loginAudioRef.current === audio) setSpeaking(true);
    }).catch(() => {
      if (loginAudioRef.current === audio) { loginAudioRef.current = null; setActiveAudio(null); readText(); }
    });
  };
  const highlighted = useLiaHighlight(greeting, speaking, activeAudio, boundaryIndex);
  const highlightedText = highlighted.map(part => <span key={part.key} className={part.highlighted ? "lia-spoken-word lia-spoken-word-active" : part.read ? "lia-spoken-word lia-spoken-word-read" : "lia-spoken-word"}>{part.text}</span>);
  speechRefLatest.current = speak;
  useEffect(() => {
    if (isAuth || hidden) return;
    const showHelp = () => {
      // Ignora disparos duplicados do mesmo clique no menu Ajuda.
      if (helpRequestInProgress.current) return;
      helpRequestInProgress.current = true;
      window.requestAnimationFrame(() => { helpRequestInProgress.current = false; });
      setOpen(true);
      speechRefLatest.current();
    };
    window.addEventListener("netinho:lia-help", showHelp);
    return () => window.removeEventListener("netinho:lia-help", showHelp);
  }, [isAuth, hidden]);
  if (hidden) return null;
  return <aside className={`netinho-assistant${!isAuth ? " netinho-assistant-menu-help" : ""}${/catalogo|catálogo/.test(pathname) ? " netinho-assistant-catalog" : ""}${isAuth ? " netinho-assistant-auth" : ""}${pathname === "/" ? " netinho-assistant-home" : ""}${position && !fixedAtFooter ? " netinho-assistant-moved" : ""}`} style={({ "--lia-footer-offset": `${footerOffset}px`, "--lia-cover-offset": `${coverOffset ?? footerOffset}px`, "--lia-login-cover-offset": `${loginCoverOffset}px` } as CSSProperties)} aria-label="Assistente de navegação LIA">
    {open && (isAuth ? <div className="netinho-assistant-panel" role="dialog" aria-label="Ajuda da LIA">
      <div className="netinho-assistant-head"><strong className={isAuth ? "text-[#facc15] uppercase" : ""}>{isAuth ? "COMO ACESSAR O SITE" : (hint?.title ?? "Ajuda")}</strong><div>
        <button type="button" aria-label={speaking ? "Parar leitura da página" : "Ouvir orientação desta página"} title={speaking ? "Parar leitura" : "Ouvir orientação"} onClick={() => { if (speaking) { loginAudioRef.current?.pause(); loginAudioRef.current = null; window.speechSynthesis?.cancel(); speechRef.current = null; setSpeaking(false); } else speak(); }}>{speaking ? <VolumeX size={17}/> : <Volume2 size={17}/>}</button>
        <button type="button" aria-label="Fechar ajuda" onClick={() => { loginAudioRef.current?.pause(); window.speechSynthesis?.cancel(); setSpeaking(false); setOpen(false); }}><X size={18}/></button>
      </div></div>
      {isAuth ? <div className="space-y-4 text-[21px] leading-[1.9] font-semibold"><p className="lia-speech-text whitespace-pre-line">{highlightedText}</p><InstallAppButton assistantStyle label="Baixar atalho" /><button type="button" className="flex items-center justify-center gap-2 rounded-lg bg-[#102a52] px-4 py-2 text-sm font-bold text-white hover:bg-[#1d467b]" onClick={() => { setOpen(true); speak(); }} aria-label="Rever o texto e ouvir novamente a locução da LIA"><RotateCcw size={16} /> Rever ajuda</button></div> : <div className="space-y-3">
        <p className="lia-speech-text whitespace-pre-line">{highlightedText}</p>
        <button type="button" className="flex items-center justify-center gap-2 rounded-lg bg-[#102a52] px-4 py-2 text-sm font-bold text-white hover:bg-[#1d467b]" onClick={speak} aria-label="Rever a ajuda e ouvir novamente a LIA"><RotateCcw size={16} /> Rever ajuda</button>
      </div>}
    </div> : createPortal(
      <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#071c37]/65 px-4 py-6" role="presentation">
        <div className="w-full max-w-[440px] max-h-[80dvh] overflow-y-auto rounded-2xl border-2 border-[#d4af37] bg-[#061c35] p-4 text-white shadow-2xl" role="dialog" aria-modal="true" aria-label="Ajuda da LIA">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/20 pb-2">
            <strong className="text-base font-extrabold uppercase">{pathname === "/" ? "AJUDA - PÁGINA INICIAL" : (hint?.title ?? "Ajuda")}</strong>
            <button type="button" aria-label="Fechar ajuda" className="rounded-lg bg-[#153a60] p-2" onClick={() => { loginAudioRef.current?.pause(); window.speechSynthesis?.cancel(); setSpeaking(false); setOpen(false); }}><X size={20}/></button>
          </div>
          <p className="lia-speech-text whitespace-pre-line">{highlightedText}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1687d9] px-4 text-sm font-bold text-white" onClick={speak}><RotateCcw size={17}/> Rever ajuda</button>
            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/40 px-4 text-sm font-bold" onClick={() => { if (speaking) { loginAudioRef.current?.pause(); window.speechSynthesis?.cancel(); setSpeaking(false); } else speak(); }}>{speaking ? <VolumeX size={17}/> : <Volume2 size={17}/>} {speaking ? "Parar áudio" : "Ouvir áudio"}</button>
          </div>
        </div>
      </div>, document.body
    ))}
    {isAuth && <button type="button" className="netinho-assistant-avatar netinho-assistant-avatar-large" aria-label={open ? "Fechar assistente LIA" : "Abrir ajuda da LIA"} aria-expanded={open} onPointerDown={fixedAtFooter ? undefined : onDragStart} onPointerMove={fixedAtFooter ? undefined : onDragMove} onPointerUp={fixedAtFooter ? undefined : onDragEnd} onPointerCancel={fixedAtFooter ? undefined : (event) => { onDragEnd(event); }} onClick={() => { if (ignoreClickRef.current) { ignoreClickRef.current = false; return; } if (open) { loginAudioRef.current?.pause(); loginAudioRef.current = null; window.speechSynthesis?.cancel(); speechRef.current = null; setSpeaking(false); setOpen(false); } else { setOpen(true); speak(); } }}>
      <img src="/images/Mascote%20LIA%20ajuda.webp" alt="Mascote LIA" width="118" height="118" decoding="async" />
    </button>}
  </aside>;
}
