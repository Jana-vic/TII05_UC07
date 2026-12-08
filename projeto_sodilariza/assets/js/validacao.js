// Captação dos elementos do formulário
const formCadastro = document.getElementById('form-cadastro');

// Validação do formulário
if (formCadastro) {
    const inputCep = document.getElementById('cep');
    const inputUf = document.getElementById('uf');
    const inputSenha = document.getElementById('senha');
    const inputConfirmarSenha = document.getElementById('confirmar-senha');
    const msgErroSenha = document.getElementById('erro-senha');
    const msgCepStatus = document.getElementById('cep-status');

    // Valida CEP
    if (inputCep) {
        inputCep.addEventListener('input', (evento) => {
            let valor = evento.target.value.replace(/\D/g, '');
            valor = valor.substring(0, 8);

            if (valor.length > 5) {
                valor = valor.replace(/(\d{5})(\d)/, '$1-$2');
            }
            evento.target.value = valor;
            inputCep.classList.remove('erro', 'input-erro');

            if (msgCepStatus) {
                msgCepStatus.textContent = '';
                msgCepStatus.classList.remove('texto-erro');
            }
        });
    }

    // Valida UF
    if (inputUf) {
        inputUf.addEventListener('input', (evento) => {
            evento.target.value = evento.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
        });
    }

    // Validação da Senha
    function validarSenha() {
        if (!inputSenha || !inputConfirmarSenha) return true;

        const senha = inputSenha.value;
        const confirma = inputConfirmarSenha.value;

        if (confirma === '') {
            if (msgErroSenha) msgErroSenha.textContent = '';
            inputConfirmarSenha.classList.remove('input-erro', 'input-sucesso');
            return false;
        }

        // Se as senhas forem diferentes, mostra o erro
        if (senha !== confirma) {
            if (msgErroSenha) msgErroSenha.textContent = 'As senhas devem coincidir';
            inputConfirmarSenha.classList.add('input-erro');
            inputConfirmarSenha.classList.remove('input-sucesso');
            return false;
        } else {
            if (msgErroSenha) msgErroSenha.textContent = '';
            inputConfirmarSenha.classList.remove('input-erro');
            inputConfirmarSenha.classList.add('input-sucesso');
            return true;
        }
    }

    function limparErroSenha() {
        msgErroSenha.textContent = '';
        inputConfirmarSenha.classList.remove('input-erro', 'input-sucesso');
        const erroTopo = document.getElementById('erro-form');
        if (erroTopo) erroTopo.textContent = '';
    }

    if (inputSenha) inputSenha.addEventListener('input', limparErroSenha);
    if (inputConfirmarSenha) inputConfirmarSenha.addEventListener('input', limparErroSenha);

    const msgErroForm = document.getElementById('erro-form');
    formCadastro.noValidate = true;

    // Validação final no envio
    formCadastro.addEventListener('submit', (evento) => {
        let formularioValido = true;
        let mensagem = '';

        formCadastro.querySelectorAll('input[required]').forEach((campo) => {
            const vazio = campo.value.trim() === '';
            campo.classList.toggle('input-erro', vazio);
            if (vazio) mensagem = 'Preencha todos os campos';
        });

        const email = document.getElementById('email').value.trim();
        if (!mensagem && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            mensagem = 'Digite um e-mail válido';
        }

        if (!mensagem && inputSenha.value.length < 6) {
            mensagem = 'A senha deve ter no mínimo 6 caracteres';
        }

        if (!validarSenha()) {
            formularioValido = false;
            if (inputConfirmarSenha) inputConfirmarSenha.focus();
        }

        if (inputCep) {
            const cep = inputCep.value.replace(/\D/g, '');
            if (cep.length !== 8) {
                formularioValido = false;
                inputCep.classList.add('input-erro');
                if (msgCepStatus) {
                    msgCepStatus.textContent = 'Informe um CEP válido com 8 números';
                    msgCepStatus.classList.add('texto-erro');
                }
            }
        }

        if (!mensagem && inputSenha.value !== inputConfirmarSenha.value) {
            mensagem = 'As senhas devem coincidir';
        }

        if (!mensagem && !formularioValido) {
            mensagem = 'Informe um CEP válido com 8 números';
        }

        if (mensagem) formularioValido = false;
        if (msgErroForm) msgErroForm.textContent = mensagem; if (msgErroForm && mensagem) msgErroForm.scrollIntoView({ behavior: 'smooth', block: 'center' });

        if (!formularioValido) {
            evento.preventDefault();
        }
    });
}

async function buscarCep(cep) {
    const url = `https://viacep.com.br/ws/${cep}/json/`;

    try {
        console.log(`Buscando CEP: ${url}`);

        const resposta = await fetch(url);

        if (!resposta.ok) {
            throw new Error(`Erro ao buscar CEP: ${resposta.status}`);
        }

        const dados = await resposta.json();

        if (dados.erro) {
            console.error(`CEP não encontrado: ${cep}`);
            return { erro: true };
        }

        return {
            erro: false,
            cep: dados.cep,
            logradouro: dados.logradouro,
            bairro: dados.bairro,
            localidade: dados.localidade,
            uf: dados.uf
        };

    } catch (erro) {
        console.error(`Erro ao buscar o CEP: ${erro.message}`);
        return null;
    }
}

const campoCep = document.getElementById('cep');

if (campoCep) {
    const campoLogradouro = document.getElementById('logradouro');
    const campoBairro = document.getElementById('bairro');
    const campoLocalidade = document.getElementById('localidade');
    const campoUf = document.getElementById('uf');
    const cepStatus = document.getElementById('cep-status');
    const btnEnviar = document.querySelector('#form-cadastro button[type="submit"]')

    const camposEndereco = [campoLogradouro, campoBairro, campoLocalidade, campoUf];

    function limparCamposEndereco(){
        camposEndereco.forEach((campo) => {
            campo.value = '';
        });
    }

    function alternarCarregamento(carregando){
        camposEndereco.forEach((campo) => {
            campo.ariaReadOnly = carregando;
            campo.classList.toggle('campo-carregado', carregando);
        });
        if (btnEnviar) {
            btnEnviar.disabled = carregando;
        }
    }

    // function limparCamposEndereco() {
    //     if (campoLogradouro) campoLogradouro.value = '';
    //     if (campoBairro) campoBairro.value = '';
    //     if (campoLocalidade) campoLocalidade.value = '';
    //     if (campoUf) campoUf.value = '';
    // }

    campoCep.addEventListener('blur', async () => {
        const cepLimpo = campoCep.value.replace(/\D/g, '');

        if (cepLimpo.length !== 8) {
            return;
        }

        cepStatus.textContent = 'Buscando CEP...';
        cepStatus.classList.remove('texto-erro');

        const endereco = await buscarCep(cepLimpo);

        if (!endereco || endereco.erro) {
            cepStatus.textContent = 'CEP não encontrado, verifique os números digitados';
            cepStatus.classList.add('texto-erro');
            campoCep.classList.add('input-erro');
            limparCamposEndereco();
            return;
        }

        campoLogradouro.value = endereco.logradouro || '';
        campoBairro.value = endereco.bairro || '';
        campoLocalidade.value = endereco.localidade || '';
        campoUf.value = endereco.uf || '';

        cepStatus.textContent = 'Endereço preenchimento automático realizado com sucesso!';
        cepStatus.classList.remove('texto-erro');
        campoCep.classList.remove('input-erro');
        campoCep.classList.add('input-sucesso');

        if(campoLogradouro.value === ''){
            campoLogradouro.focus();

        }
    });
}
 