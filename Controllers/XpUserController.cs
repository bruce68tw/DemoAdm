using Base.Models;
using BaseWeb.Controllers;
using BaseWeb.Services;
using Microsoft.AspNetCore.Mvc;

namespace DemoAdm.Controllers
{
    public class XpUserController : BaseCrudCtrl
    {
        public async Task<ActionResult> Read()
        {
            return await new XgUserRead().ReadA(this, false);
        }

        [HttpPost]
        public async Task<ContentResult> GetPage(DtDto dt)
        {
            return JsonToCnt(await new XgUserRead().GetPageA(Ctrl, dt));
        }

        public override XgUserEdit EditSvc()
        {
            return new XgUserEdit(Ctrl);
        }

    }//class
}
