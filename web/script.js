// Menu do celular: o popover já abre e fecha pelos botões; aqui, o que ele não faz sozinho.
const menu = document.getElementById('menu');

const fechar = () => {
  if (menu.matches(':popover-open')) menu.hidePopover();
};

// Escolher um link fecha o menu.
menu.addEventListener('click', (evento) => {
  if (evento.target.closest('a')) fechar();
});

// Passando para a tela larga (o mesmo corte do style.css), o menu aberto vira a barra.
matchMedia('(min-width: 561px)').addEventListener('change', (tela) => {
  if (tela.matches) fechar();
});
